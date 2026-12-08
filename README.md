# 🌿 Plant Disease Detection

Application intelligente de détection des maladies des plantes à partir d'une image. Le système utilise le Deep Learning pour analyser une feuille, identifier une éventuelle maladie et fournir des informations complémentaires grâce à un assistant IA.

## 🌐 Démonstration en ligne

- **Application Web :** [https://plant-disease-detection-beige.vercel.app/](https://plant-disease-detection-beige.vercel.app/)
- **Backend API :** [https://sabrinekk-plant-api.hf.space](https://sabrinekk-plant-api.hf.space)
- **Hugging Face Space :** [https://huggingface.co/spaces/sabrinekk/plant-api](https://huggingface.co/spaces/sabrinekk/plant-api)
- **Dépôt GitHub :** [https://github.com/sabrinekri/plant-disease-detection](https://github.com/sabrinekri/plant-disease-detection)
- **Documentation API :** [https://sabrinekk-plant-api.hf.space/docs](https://sabrinekk-plant-api.hf.space/docs)

> Le backend est hébergé sur l'offre gratuite de Hugging Face : après une période d'inactivité, il se met en veille et la **première requête peut prendre environ une minute**.

## 📌 Présentation du projet

Ce projet a pour objectif de développer une application web capable de détecter les maladies des plantes à partir de photographies de feuilles.

L'utilisateur peut importer une image, obtenir une prédiction du modèle de Deep Learning et consulter les informations associées au résultat. Une interface conversationnelle permet également de poser des questions sur le diagnostic.

Le projet s'intéresse aussi à la différence entre les images de laboratoire et les images prises dans des conditions réelles, afin d'améliorer la capacité de généralisation du modèle.

## 🎯 Objectifs

- Détecter automatiquement les maladies des plantes à partir d'images.
- Classifier les images parmi 38 classes.
- Étudier la généralisation du modèle sur des images réelles.
- Améliorer les performances grâce à l'adaptation du modèle.
- Explorer l'utilisation d'un ensemble de modèles et du Test-Time Augmentation (TTA).
- Intégrer un assistant conversationnel basé sur l'IA générative.
- Déployer une application web accessible en ligne.

## 🛠️ Technologies utilisées

| Domaine | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Deep Learning | TensorFlow, Keras |
| Modèle | MobileNetV2 |
| IA générative | Groq API |
| Déploiement Frontend | Vercel |
| Déploiement Backend | Hugging Face Spaces |
| Automatisation | GitHub Actions |
| Gestion de versions | Git, GitHub, Git LFS |

## 🏗️ Architecture du projet

L'application repose sur une architecture frontend/backend séparée.

```text
                  UTILISATEUR
                       |
                       v
              APPLICATION WEB
                React + Vite
                       |
                       | HTTP / API
                       v
                FASTAPI BACKEND
                       |
             +---------+---------+
             |                   |
             v                   v
       MODÈLE IA             ASSISTANT IA
      TensorFlow/Keras         Groq API
             |                   |
             v                   v
       Prédiction             Réponse
       maladie               conversationnelle
             |                   |
             +---------+---------+
                       |
                       v
                 RÉSULTAT
```

### Déploiement

- Le frontend React est hébergé sur **Vercel**.
- Le backend FastAPI est hébergé sur **Hugging Face Spaces**.
- Le modèle TensorFlow/Keras est chargé côté backend.
- L'assistant conversationnel utilise l'API Groq. Il reçoit le résultat de l'analyse (plante, état, maladie, confiance) pour répondre en tenant compte du diagnostic.

## 🧠 Modèle de Deep Learning

Le projet utilise MobileNetV2 pour la classification des maladies des plantes.

Le modèle reçoit une image de feuille, effectue le prétraitement nécessaire, puis produit des scores de prédiction pour les 38 classes.

**Paramètres principaux :**

- Architecture : MobileNetV2
- Framework : TensorFlow / Keras
- Taille d'entrée : 224 × 224 pixels
- Nombre de classes : 38
- Seuil de confiance utilisé dans l'application : 0,70

### Note de compatibilité du modèle

Le modèle d'origine a été sauvegardé avec **Keras 3.13.2**, qui demande Python 3.11 ou plus. Le Space Hugging Face (SDK Gradio) tourne en **Python 3.10** et installe un Keras plus ancien, qui refuse l'option vide `quantization_config: null` présente dans la dernière couche.

Le fichier `backend/final_model.keras` du dépôt est donc une **version corrigée** : le script `backend/patch_model.py` retire cette option, sans modifier les poids. Pour régénérer cette version à partir de l'original :

```bash
cd backend
# placer le modèle original dans backend/final_model.keras, puis :
python patch_model.py
# remplacer final_model.keras par final_model_patched.keras
```

## 🧪 Expérimentations et résultats

Plusieurs expériences ont été réalisées pour évaluer le comportement du modèle sur les images de laboratoire et les images prises dans des conditions réelles.

| Expérience | Résultat |
|---|---:|
| Fine-tuning sur PlantVillage | 95,9 % |
| Même modèle évalué sur des images terrain, sans adaptation | 26,7 % |
| Après adaptation | 47,9 % |
| Ensemble de modèles + TTA | 53,4 % |

> **Remarque :** Les valeurs sont présentées comme des scores de performance rapportés. La métrique exacte (Accuracy, F1-score ou autre) et les jeux de test utilisés doivent être précisés dans le rapport expérimental pour garantir une comparaison rigoureuse.

### Interprétation des résultats

**1. Fine-tuning sur PlantVillage — 95,9 %**

Le modèle obtient un résultat élevé sur les données PlantVillage. Cela montre sa capacité à apprendre les caractéristiques des images utilisées pendant cette expérimentation.

**2. Évaluation sur les images terrain — 26,7 %**

La performance diminue fortement lorsque le même modèle est évalué sur des images prises dans des conditions réelles.

Cette différence peut s'expliquer par le changement de domaine (*Domain Shift*) : éclairage, arrière-plan, qualité des images, orientation des feuilles et conditions de prise de vue.

**3. Après adaptation — 47,9 %**

L'adaptation permet d'améliorer le résultat sur les images terrain. Le modèle devient plus adapté aux caractéristiques des nouvelles images.

**4. Ensemble + TTA — 53,4 %**

La combinaison de plusieurs prédictions (*Ensemble*) et de transformations appliquées à l'image au moment de l'inférence (*Test-Time Augmentation*) améliore encore le score obtenu.

### Comparaison des résultats

```text
PlantVillage fine-tuning        95,9 %
Images terrain sans adaptation  26,7 %
Après adaptation                47,9 %
Ensemble + TTA                  53,4 %
```

L'objectif principal de ces expérimentations est d'améliorer la robustesse du modèle dans des conditions réelles, et pas uniquement ses performances sur des images de laboratoire.

## 💬 Assistant conversationnel IA

L'application intègre un assistant conversationnel qui utilise l'API Groq.

Il permet notamment de :

- Poser des questions sur une maladie détectée.
- Comprendre les symptômes associés.
- Obtenir des informations sur les traitements possibles.
- Recevoir des conseils généraux de prévention.
- Discuter du résultat d'une analyse.

**Modèle Groq utilisé :** `openai/gpt-oss-120b`

L'assistant utilise la clé API stockée dans les variables secrètes du backend. Cette clé n'est jamais exposée dans le frontend.

> Les réponses de l'assistant sont générées par un modèle de langage et peuvent contenir des erreurs. Le diagnostic et les conseils sont **indicatifs** et ne remplacent pas l'avis d'un expert agricole.

## ⚙️ Installation et exécution en local

### Prérequis

- Python 3.10 ou plus
- Node.js 18 ou plus
- Git et **Git LFS** (le modèle `final_model.keras` est stocké avec Git LFS)
- Une clé API Groq (https://console.groq.com/keys)

### 1. Cloner le dépôt

Installer Git LFS **avant** le clonage, sinon `final_model.keras` sera un simple fichier pointeur de quelques octets et le backend ne démarrera pas :

```bash
git lfs install
git clone https://github.com/sabrinekri/plant-disease-detection.git
cd plant-disease-detection
```

### 2. Lancer le backend

Accéder au dossier backend :

```bash
cd backend
```

Créer un environnement virtuel :

```bash
python -m venv env
```

Activer l'environnement sous Windows :

```bash
env\Scripts\activate
```

Sous Linux ou macOS :

```bash
source env/bin/activate
```

Installer les dépendances :

```bash
pip install -r requirements.txt
```

Configurer les variables d'environnement dans un fichier `backend/.env` (ce fichier ne doit jamais être publié sur GitHub) :

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
ALLOWED_ORIGINS=http://localhost:5173
```

Lancer le backend :

```bash
uvicorn app:app --host 0.0.0.0 --port 8000
```

Le backend sera accessible à l'adresse :

```text
http://localhost:8000
```

Documentation interactive :

```text
http://localhost:8000/docs
```

### 3. Lancer le frontend

Ouvrir un deuxième terminal et accéder au dossier frontend :

```bash
cd frontend
```

Installer les dépendances :

```bash
npm install
```

Créer un fichier `frontend/.env` :

```env
VITE_API_URL=http://localhost:8000
```

Lancer l'application :

```bash
npm run dev
```

Le frontend sera accessible à l'adresse :

```text
http://localhost:5173
```

> La caméra du navigateur exige `localhost` ou une connexion HTTPS.

## 🔐 Configuration des variables d'environnement

### Backend — Hugging Face

Dans les paramètres du Space Hugging Face (**Settings > Variables and secrets**), ajouter :

| Nom | Type | Valeur |
|---|---|---|
| `GROQ_API_KEY` | Secret | Votre clé API Groq |
| `GROQ_MODEL` | Variable | `openai/gpt-oss-120b` |
| `ALLOWED_ORIGINS` | Variable | `https://plant-disease-detection-beige.vercel.app` |

Ne jamais publier la clé Groq dans le dépôt GitHub ou dans le frontend.

### Frontend — Vercel

Dans les paramètres du projet Vercel, ajouter :

| Nom | Valeur |
|---|---|
| `VITE_API_URL` | `https://sabrinekk-plant-api.hf.space` |

Après modification des variables d'environnement, effectuer un nouveau déploiement du frontend.

## 🚀 Déploiement

### 1. Backend — Hugging Face Spaces

Le backend est déployé sur Hugging Face Spaces (SDK Gradio, matériel **CPU basic**).

URL :

[https://huggingface.co/spaces/sabrinekk/plant-api](https://huggingface.co/spaces/sabrinekk/plant-api)

Les fichiers du dossier `backend/` sont synchronisés vers le Space grâce à GitHub Actions.

Après la synchronisation, Hugging Face peut reconstruire et redémarrer l'application.

### 2. Frontend — Vercel

Le frontend est déployé sur Vercel.

URL :

[https://plant-disease-detection-beige.vercel.app/](https://plant-disease-detection-beige.vercel.app/)

Le projet Vercel utilise le dossier `frontend` comme répertoire du frontend et la variable `VITE_API_URL` pour communiquer avec le backend.

## 🔄 Automatisation avec GitHub Actions

Le projet utilise GitHub Actions pour automatiser la synchronisation du backend vers Hugging Face Spaces.

Le workflow est défini dans :

```text
.github/workflows/sync-hf.yml
```

### Fonctionnement

1. Un changement est envoyé sur GitHub.
2. GitHub Actions déclenche le workflow selon les événements configurés.
3. Le job `sync` récupère le dépôt.
4. Les fichiers du dossier `backend/` sont envoyés vers Hugging Face Spaces.
5. Hugging Face reçoit les modifications et peut reconstruire l'application.

### Configuration GitHub

Les éléments suivants sont configurés dans les secrets et variables du dépôt :

| Nom | Type | Description |
|---|---|---|
| `HF_TOKEN` | Secret | Token Hugging Face avec permission d'écriture |
| `HF_SPACE` | Variable | `sabrinekk/plant-api` |

Cette automatisation facilite la mise à jour du backend après les modifications du code.

## 🔌 API Backend

Le backend expose plusieurs endpoints FastAPI.

| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Vérifier l'état du backend et du modèle |
| POST | `/api/predict` | Analyser une image et prédire la classe |
| POST | `/api/chat` | Envoyer un message à l'assistant IA |
| GET | `/docs` | Consulter la documentation interactive |

### Vérifier l'état du backend

```http
GET /api/health
```

Exemple de réponse :

```json
{
  "status": "ok",
  "classes": 38,
  "device": "CPU",
  "model": "loaded"
}
```

### Effectuer une prédiction

```http
POST /api/predict
Content-Type: multipart/form-data
```

Le champ attendu pour l'image est :

```text
file
```

Exemple de réponse :

```json
{
  "plante": "Tomato",
  "etat": "Malade",
  "maladie": "Late blight",
  "confiance": 0.97,
  "fiable": true,
  "seuil": 0.7,
  "top3": [
    { "label": "Tomato - Late blight", "prob": 0.97 },
    { "label": "Tomato - Early blight", "prob": 0.02 },
    { "label": "Tomato - Septoria leaf spot", "prob": 0.005 }
  ]
}
```

`fiable` vaut `false` lorsque la confiance est inférieure au seuil de 0,70.

### Discuter avec l'assistant

```http
POST /api/chat
Content-Type: application/json
```

Corps de la requête (le champ `diagnostic` est facultatif) :

```json
{
  "messages": [
    { "role": "user", "content": "Comment traiter cette maladie ?" }
  ],
  "diagnostic": {
    "plante": "Tomato",
    "etat": "Malade",
    "maladie": "Late blight",
    "confiance": 0.97,
    "fiable": true,
    "top3": [{ "label": "Tomato - Late blight", "prob": 0.97 }]
  }
}
```

Réponse :

```json
{ "reply": "..." }
```

## 🧰 Structure du projet

```text
plant-disease-detection/
│
├── .github/
│   └── workflows/
│       └── sync-hf.yml
│
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── README.md              (en-tête de configuration du Space Hugging Face)
│   ├── final_model.keras      (Git LFS)
│   ├── class_names.json
│   ├── patch_model.py
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
└── README.md
```

## ⚠️ Dépannage

### Première requête très lente

Sur l'offre gratuite, le Space se met en veille après un temps d'inactivité. Attendre environ une minute, puis réessayer.

### Erreur : Clé API Groq manquante

Vérifier que `GROQ_API_KEY` est bien configurée dans les secrets Hugging Face, puis redémarrer le Space.

### Erreur : 502 Bad Gateway

Vérifier :

- L'état du Space Hugging Face.
- Les logs du backend.
- Le chargement du modèle.
- La présence des variables d'environnement nécessaires.
- Que `GROQ_MODEL` correspond à un modèle disponible (https://console.groq.com/docs/models).

### Erreur : CORS

Vérifier que l'adresse exacte du frontend Vercel est présente dans `ALLOWED_ORIGINS`, sans `/` à la fin.

Exemple :

```env
ALLOWED_ORIGINS=https://plant-disease-detection-beige.vercel.app,http://localhost:5173
```

### Erreur : Backend inaccessible depuis Vercel

Vérifier la variable :

```env
VITE_API_URL=https://sabrinekk-plant-api.hf.space
```

Attention : utiliser l'URL du backend API, et non l'adresse de la page Hugging Face du Space.

Après une modification de cette variable, redéployer le frontend.

### Erreur : `Unrecognized keyword arguments passed to Dense: {'quantization_config'...}`

Le modèle original est chargé par un Keras plus ancien. Utiliser le modèle corrigé avec `patch_model.py` (voir « Note de compatibilité du modèle »).

### Erreur au démarrage local : le modèle ne se charge pas

Si `backend/final_model.keras` pèse seulement quelques octets, Git LFS n'était pas installé au moment du clonage. Lancer `git lfs install` puis `git lfs pull`.

## 🔒 Sécurité

- La clé API Groq est stockée dans les secrets du backend.
- Aucune clé secrète ne doit être intégrée dans le code frontend.
- Les fichiers `.env` ne doivent jamais être envoyés sur GitHub.
- Les communications frontend/backend utilisent les endpoints HTTP de l'API.
- Les origines autorisées sont configurées avec CORS.
- La route `/api/chat` est publique : surveiller l'utilisation du quota Groq.

## 👩‍💻 Auteurs

- **Sabrine Krid**
- **Eya Jarraya**

## 📄 Licence

Projet académique réalisé dans le cadre d'un travail universitaire.