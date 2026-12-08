
import io
import json
import os
from pathlib import Path
from typing import Literal, Optional

# ============================================================
# 1. CONFIGURATION
# ============================================================

os.environ.setdefault("GRADIO_SSR_MODE", "false")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")

# Importer spaces avant TensorFlow
import spaces

import httpx
import numpy as np
import tensorflow as tf
import gradio as gr
import uvicorn

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field


BASE = Path(__file__).resolve().parent

load_dotenv(BASE / ".env")

IMG_SIZE = (224, 224)
SEUIL = 0.70

PORT = int(
    os.getenv("PORT")
    or os.getenv("GRADIO_SERVER_PORT")
    or "7860"
)

# ============================================================
# 2. CHARGEMENT DU MODELE
# ============================================================

print("Chargement du modèle TensorFlow...", flush=True)

model = tf.keras.models.load_model(
    BASE / "final_model.keras",
    compile=False
)

class_names = json.loads(
    (BASE / "class_names.json").read_text(encoding="utf-8")
)

print(f"Modèle chargé : {len(class_names)} classes", flush=True)


# ============================================================
# 3. APPLICATION FASTAPI
# ============================================================

app = FastAPI(
    title="Plant Disease Detection API",
    description="API de détection des maladies des plantes",
    version="1.0.0"
)

ORIGINS = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# 4. FONCTIONS UTILITAIRES
# ============================================================

def parse_class(name: str):
    plante, maladie = name.split("___")

    plante = plante.replace("_", " ").strip()
    maladie = maladie.replace("_", " ").strip()

    etat = (
        "Saine"
        if maladie.lower() == "healthy"
        else "Malade"
    )

    return plante, etat, maladie


def short(name: str):
    return name.replace("___", " - ").replace("_", " ")


# ============================================================
# 5. FONCTION COMMUNE DE PREDICTION
# ============================================================

def predict_image(img: Image.Image):

    img = img.convert("RGB")

    x = np.array(
        img.resize(IMG_SIZE),
        dtype="float32"
    )[None]

    probs = model.predict(x, verbose=0)[0]

    top = np.argsort(probs)[::-1][:3]

    plante, etat, maladie = parse_class(
        class_names[top[0]]
    )

    confiance = float(probs[top[0]])

    return {
        "plante": plante,
        "etat": etat,
        "maladie": maladie,
        "confiance": confiance,
        "fiable": confiance >= SEUIL,
        "seuil": SEUIL,
        "top3": [
            {
                "label": short(class_names[i]),
                "prob": float(probs[i])
            }
            for i in top
        ]
    }


# ============================================================
# 6. ROUTE HEALTH
# ============================================================

@app.get("/api/health")
def health():

    return {
        "status": "ok",
        "classes": len(class_names),
        "device": "CPU",
        "model": "loaded"
    }


# ============================================================
# 7. ROUTE PREDICTION FASTAPI
# ============================================================

@app.post("/api/predict")
def predict(file: UploadFile = File(...)):

    try:
        img = Image.open(
            io.BytesIO(file.file.read())
        ).convert("RGB")

        return predict_image(img)

    except (UnidentifiedImageError, OSError):

        raise HTTPException(
            status_code=400,
            detail="Fichier image invalide (JPG ou PNG attendu)."
        )


# ============================================================
# 8. MODELES DU CHATBOT
# ============================================================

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


# ============================================================
# 9. PROMPT DU CHATBOT
# ============================================================

SYSTEM_BASE = (
    "Tu es un assistant spécialisé en santé des plantes, intégré "
    "à une application qui analyse des photos de feuilles avec un "
    "modèle de classification MobileNetV2, 38 classes, PlantVillage "
    "et PlantDoc. Réponds dans la langue de l'utilisateur, de façon "
    "claire et concrète : symptômes à vérifier, causes, traitements "
    "biologiques d'abord, puis chimiques si nécessaire, prévention. "
    "Écris en texte simple : pas de titres markdown, pas de tableaux, "
    "des phrases courtes et des tirets pour les listes. Reste dans le "
    "domaine des plantes, du jardinage et de l'agriculture. Rappelle "
    "que le diagnostic de l'application est indicatif et qu'en cas "
    "de doute ou de forte infestation, il faut consulter un expert "
    "ou un service agricole."
)


def build_system_prompt(d: Optional[Diagnostic]):

    if d is None:
        return (
            SYSTEM_BASE
            + "\n\nAucune photo n'a encore été analysée : "
            "réponds aux questions générales."
        )

    lignes = [
        f"- Plante : {d.plante}",
        f"- État : {d.etat}",
        f"- Maladie prédite : "
        f"{d.maladie if d.etat == 'Malade' else 'aucune (feuille saine)'}",
        f"- Confiance du modèle : {d.confiance:.0%}"
    ]

    if d.top3:
        lignes.append(
            "- Top 3 : "
            + " ; ".join(
                f"{t.label} ({t.prob:.0%})"
                for t in d.top3
            )
        )

    contexte = (
        "Résultat de l'analyse de la photo de l'utilisateur :\n"
        + "\n".join(lignes)
    )

    if not d.fiable:
        contexte += (
            "\nLa confiance est inférieure au seuil : "
            "l'identification est incertaine. "
            "Dis-le clairement, évite d'affirmer la maladie "
            "et conseille de reprendre la photo."
        )

    return SYSTEM_BASE + "\n\n" + contexte


# ============================================================
# 10. ROUTE CHAT GROQ
# ============================================================

@app.post("/api/chat")
def chat(req: ChatRequest):

    api_key = os.getenv("GROQ_API_KEY")

    model_name = os.getenv(
        "GROQ_MODEL",
        "llama-3.3-70b-versatile"
    ).strip()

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
        ] + [
            m.model_dump()
            for m in req.messages
        ]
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

            print(
                "ERREUR GROQ:",
                r.status_code,
                r.text[:1000],
                flush=True
            )

            raise HTTPException(
                status_code=502,
                detail=f"Erreur Groq ({r.status_code})."
            )

        data = r.json()

        reply = data["choices"][0]["message"]["content"]

        return {
            "reply": (reply or "").strip()
        }

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail="Groq met trop de temps à répondre."
        )

    except httpx.HTTPError as e:

        print("ERREUR HTTP:", repr(e), flush=True)

        raise HTTPException(
            status_code=502,
            detail="Erreur de communication avec Groq."
        )

    except (KeyError, IndexError, ValueError) as e:

        print("ERREUR REPONSE:", repr(e), flush=True)

        raise HTTPException(
            status_code=502,
            detail="Réponse inattendue de Groq."
        )


# ============================================================
# 11. GRADIO : FONCTION ZERO GPU
# ============================================================

# Cette fonction est un véritable événement Gradio.
# Elle utilise TensorFlow sur CPU, même si ZeroGPU alloue un GPU.

@spaces.GPU(duration=30)
def gradio_predict(image):

    if image is None:
        return {"error": "Veuillez sélectionner une image."}

    try:
        return predict_image(image)

    except Exception as e:
        print("ERREUR PREDICTION GRADIO:", repr(e), flush=True)
        return {"error": "Impossible d'analyser cette image."}


# ============================================================
# 12. INTERFACE GRADIO
# ============================================================

with gr.Blocks(
    title="Plant Disease Detection"
) as demo:

    gr.Markdown(
        """
        # 🌱 Plant Disease Detection

        Application de détection des maladies des plantes.

        Cette interface permet de tester le modèle.
        
        - API : `/api/health`
        - Prédiction : `/api/predict`
        - Chatbot : `/api/chat`
        - Documentation : `/docs`
        """
    )

    gr.Markdown("## Tester le modèle")

    image_input = gr.Image(
        type="pil",
        label="Importer une image de feuille"
    )

    predict_button = gr.Button(
        "Analyser l'image"
    )

    prediction_output = gr.JSON(
        label="Résultat du diagnostic"
    )

    predict_button.click(
        fn=gradio_predict,
        inputs=image_input,
        outputs=prediction_output
    )


# ============================================================
# 13. MONTER GRADIO SUR FASTAPI
# ============================================================

app = gr.mount_gradio_app(
    app,
    demo,
    path="/",
    ssr_mode=False
)


# ============================================================
# 14. DEMARRAGE DU SERVEUR
# ============================================================

if __name__ == "__main__":

    print(
        f"Plant Disease API starting on port {PORT}",
        flush=True
    )

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=PORT,
        log_level="info",
        access_log=True
    )
