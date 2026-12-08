import io
import json
import os
from pathlib import Path
from typing import Literal, Optional

import httpx
import numpy as np
import tensorflow as tf
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field
import gradio as gr
import uvicorn

os.environ.setdefault("GRADIO_SSR_MODE", "false") 

BASE = Path(__file__).parent
load_dotenv(BASE / ".env")
IMG_SIZE = (224, 224)
SEUIL = 0.70  # en dessous, on demande une autre photo

model = tf.keras.models.load_model(BASE / "final_model.keras")
class_names = json.loads((BASE / "class_names.json").read_text())

app = FastAPI(title="API maladies des plantes")
ORIGINS = [o.strip() for o in os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


def parse_class(name: str):
    plante, maladie = name.split("___")
    plante = plante.replace("_", " ").strip()
    maladie = maladie.replace("_", " ").strip()
    etat = "Saine" if maladie.lower() == "healthy" else "Malade"
    return plante, etat, maladie


def short(name: str) -> str:
    return name.replace("___", " - ").replace("_", " ")


@app.get("/api/health")
def health():
    return {"status": "ok", "classes": len(class_names)}


@app.post("/api/predict")
def predict(file: UploadFile = File(...)):
    try:
        img = Image.open(io.BytesIO(file.file.read())).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="Fichier image invalide (JPG ou PNG attendu).")

    x = np.array(img.resize(IMG_SIZE), dtype="float32")[None]  # pixels dans [0, 255]
    probs = model.predict(x, verbose=0)[0]
    top = np.argsort(probs)[::-1][:3]

    plante, etat, maladie = parse_class(class_names[top[0]])
    confiance = float(probs[top[0]])

    return {
        "plante": plante,
        "etat": etat,
        "maladie": maladie,
        "confiance": confiance,
        "fiable": confiance >= SEUIL,
        "seuil": SEUIL,
        "top3": [{"label": short(class_names[i]), "prob": float(probs[i])} for i in top],
    }


# ---------------------------------------------------------------------------
# Chatbot (API xAI / Grok)
# ---------------------------------------------------------------------------
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class Top(BaseModel):
    label: str = Field(max_length=120)
    prob: float


class Diagnostic(BaseModel):
    plante: str = Field(max_length=80)
    etat: str = Field(max_length=20)
    maladie: str = Field(max_length=120)
    confiance: float
    fiable: bool = True
    top3: list[Top] = Field(default_factory=list, max_length=3)


class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=30)
    diagnostic: Optional[Diagnostic] = None


SYSTEM_BASE = (
    "Tu es un assistant spécialisé en santé des plantes, intégré à une application qui "
    "analyse des photos de feuilles avec un modèle de classification (MobileNetV2, 38 classes, "
    "PlantVillage et PlantDoc). Réponds dans la langue de l'utilisateur, de façon claire et "
    "concrète : symptômes à vérifier, causes, traitements (biologiques d'abord, puis "
    "chimiques si nécessaire), prévention. Écris en texte simple : pas de titres markdown, "
    "pas de tableaux, des phrases courtes et des tirets pour les listes. Reste dans le "
    "domaine des plantes, du jardinage et de l'agriculture. Rappelle que le diagnostic de "
    "l'application est indicatif et qu'en cas de doute ou de forte infestation, il faut "
    "consulter un expert ou un service agricole."
)


def build_system_prompt(d: Optional[Diagnostic]) -> str:
    if d is None:
        return SYSTEM_BASE + "\n\nAucune photo n'a encore été analysée : réponds aux questions générales."
    lignes = [
        f"- Plante : {d.plante}",
        f"- État : {d.etat}",
        f"- Maladie prédite : {d.maladie if d.etat == 'Malade' else 'aucune (feuille saine)'}",
        f"- Confiance du modèle : {d.confiance:.0%}",
    ]
    if d.top3:
        lignes.append("- Top 3 : " + " ; ".join(f"{t.label} ({t.prob:.0%})" for t in d.top3))
    contexte = "Résultat de l'analyse de la photo de l'utilisateur :\n" + "\n".join(lignes)
    if not d.fiable:
        contexte += (
            "\nLa confiance est inférieure au seuil : l'identification est incertaine. "
            "Dis-le clairement, évite d'affirmer la maladie et conseille de reprendre la photo."
        )
    return SYSTEM_BASE + "\n\n" + contexte


@app.post("/api/chat")
def chat(req: ChatRequest):
    api_key = os.getenv("GROQ_API_KEY")
    model_name = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Clé API Groq manquante."
        )

    payload = {
        "model": model_name,
        "temperature": 0.4,
        "messages": [
            {
                "role": "system",
                "content": build_system_prompt(req.diagnostic)
            }
        ] + [m.model_dump() for m in req.messages],
    }

    try:
        r = httpx.post(
            GROQ_URL,
            json=payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            },
            timeout=90.0
        )

        if r.status_code != 200:
            print("ERREUR GROQ :", r.status_code)
            print("DETAIL GROQ :", r.text)

            raise HTTPException(
                status_code=502,
                detail=f"Groq ({r.status_code}) : {r.text[:1000]}"
            )

        data = r.json()
        reply = data["choices"][0]["message"]["content"]

        return {"reply": (reply or "").strip()}

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Groq met trop de temps à répondre."
        )

    except httpx.HTTPError as e:
        print("ERREUR HTTP :", repr(e))
        raise HTTPException(
            status_code=502,
            detail="Erreur de communication avec Groq."
        )

    except (KeyError, IndexError, ValueError) as e:
        print("ERREUR REPONSE :", repr(e))
        raise HTTPException(
            status_code=502,
            detail="Réponse inattendue de Groq."
        )

with gr.Blocks(title="API maladies des plantes") as demo:
    gr.Markdown("API en ligne : /api/health, /api/predict, /api/chat")

app = gr.mount_gradio_app(app, demo, path="/", ssr_mode=False)
print("PORT:", os.getenv("PORT"), "| GRADIO_SERVER_PORT:", os.getenv("GRADIO_SERVER_PORT"), "| SSR:", os.getenv("GRADIO_SSR_MODE"), flush=True)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", 7860)))