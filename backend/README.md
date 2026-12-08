---
title: Plant Disease API
emoji: 🌿
colorFrom: green
colorTo: green
sdk: gradio
app_file: app.py
python_version: "3.11"
pinned: false
---

API FastAPI de détection des maladies des plantes (MobileNetV2) avec chatbot Groq.

- `GET /api/health`
- `POST /api/predict` (image)
- `POST /api/chat`

Secrets à définir dans les réglages du Space : `GROQ_API_KEY`.
Variables : `GROQ_MODEL`, `ALLOWED_ORIGINS`.