# Détection des maladies des plantes (React + FastAPI)

```
plant_app_react/
├── backend/    API FastAPI qui charge final_model.keras
└── frontend/   Interface React (Vite)
```

## Clé API Grok (chatbot)

Créez une clé sur https://console.x.ai, puis :

```bash
cd backend
cp .env.example .env     # Windows : copy .env.example .env
# éditez .env et collez votre clé dans XAI_API_KEY
```

La clé reste côté serveur : elle n'est jamais envoyée au navigateur. Le modèle se change avec `XAI_MODEL`
dans `.env` (par défaut `grok-4.7` ; vérifiez le nom exact dans la console xAI).

## Lancer

Terminal 1 (API, port 8000) :

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows : .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --port 8000
```

Terminal 2 (interface, port 5173) :

```bash
cd frontend
npm install
npm run dev
```

Ouvrez http://localhost:5173.

## Notes

- Le proxy Vite redirige `/api` vers `localhost:8000` : pas de configuration CORS à faire en local.
- `POST /api/predict` reçoit une image (champ `file`) et renvoie plante, état, maladie, confiance et top 3.
- Le seuil de confiance (0,70) est la constante `SEUIL` dans `backend/main.py`.
- `POST /api/chat` reçoit l'historique de la conversation et le dernier diagnostic, les transmet à Grok
  (`https://api.x.ai/v1/chat/completions`) avec un prompt système qui contient le résultat du modèle.
- La caméra du navigateur exige `localhost` ou HTTPS.
