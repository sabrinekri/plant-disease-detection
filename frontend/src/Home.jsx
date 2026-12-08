import { Link } from "react-router-dom";

/* ---------- Feuille annotée (hero) ---------- */
function HeroLeaf() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <svg viewBox="0 0 420 460" className="leaf-svg">
        <defs>
          <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c9f27a" />
            <stop offset="0.55" stopColor="#4caf63" />
            <stop offset="1" stopColor="#1b5e3b" />
          </linearGradient>
          <radialGradient id="lg2" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M210 20C340 70 400 200 330 330 290 400 240 430 210 440 180 430 130 400 90 330 20 200 80 70 210 20Z"
          fill="url(#lg1)"
        />
        <path
          d="M210 20C340 70 400 200 330 330 290 400 240 430 210 440 180 430 130 400 90 330 20 200 80 70 210 20Z"
          fill="url(#lg2)"
        />
        <path d="M210 40V440M210 130L290 90M210 200L320 150M210 270L305 225M210 130L130 90M210 200L100 150M210 270L115 225" stroke="#0f3a24" strokeOpacity="0.45" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="272" cy="262" r="16" fill="#6b3b1f" fillOpacity="0.8" />
        <circle cx="150" cy="300" r="10" fill="#6b3b1f" fillOpacity="0.7" />
      </svg>
      <span className="tag tag-1"><i />Nervures</span>
      <span className="tag tag-2"><i />Taches</span>
      <span className="tag tag-3"><i />Bords</span>
    </div>
  );
}

const FEATURES = [
  { icon: "📷", title: "Une photo suffit.", text: "Importez une image ou utilisez la caméra de votre téléphone, directement au champ." },
  { icon: "🧠", title: "38 classes reconnues.", text: "MobileNetV2 entraîné sur PlantVillage et PlantDoc pour identifier la plante et sa maladie." },
  { icon: "💬", title: "Un assistant qui explique.", text: "Posez vos questions sur le traitement et la prévention, il connaît votre diagnostic." },
];

const STEPS = [
  { title: "Photographiez la feuille", text: "Feuille seule, bien éclairée, au centre de l'image." },
  { title: "Lisez le diagnostic", text: "Plante, état, niveau de confiance et les 3 prédictions les plus probables." },
  { title: "Demandez conseil", text: "L'assistant propose un traitement et des gestes de prévention." },
];

export default function Home() {
  return (
    <>
      <header className="hero">
        <p className="badge"><span className="dot" /> Modèle MobileNetV2 · 38 classes</p>
        <h1>Détectez les maladies de vos plantes en une photo.</h1>
        <p className="hero-sub">
          Une analyse rapide de la feuille, un diagnostic clair et un assistant pour savoir quoi faire ensuite.
          Résultat indicatif : il ne remplace pas l'avis d'un expert.
        </p>
        <div className="hero-cta">
          <Link className="btn btn-lime btn-lg" to="/analyse">Commencer l'analyse</Link>
          <Link className="btn btn-ghost btn-lg" to="/assistant">Parler à l'assistant</Link>
        </div>
        <HeroLeaf />
      </header>

      <section className="features" aria-label="Fonctionnalités">
        {FEATURES.map((f) => (
          <article key={f.title} className="glass feature">
            <span className="feature-icon" aria-hidden="true">{f.icon}</span>
            <h2>{f.title}</h2>
            <p>{f.text}</p>
          </article>
        ))}
      </section>

      <section className="how" aria-label="Comment ça marche">
        <h2>Comment ça marche</h2>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.title} className="glass">
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}