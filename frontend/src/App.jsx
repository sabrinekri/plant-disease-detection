import { useCallback, useEffect, useState } from "react";
import { NavLink, Link, Route, Routes, useLocation } from "react-router-dom";
import Home from "./Home.jsx";
import Analyse from "./Analyse.jsx";
import Chat from "./Chat.jsx";
const API = import.meta.env.VITE_API_URL ?? "";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const isChat = useLocation().pathname === "/assistant";
  // L'état de l'analyse vit ici pour être partagé entre « Analyse » et « Assistant ».
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const analyze = useCallback(async (f) => {
    setFile(f);
    setStatus("loading");
    setResult(null);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", f);
      const res = await fetch(`${API}/api/predict`, { method: "POST", body });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.detail || `Erreur serveur (${res.status}).`);
      }
      setResult(await res.json());
      setStatus("done");
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Le serveur d'analyse ne répond pas. Vérifiez que le backend tourne sur le port 8000."
          : e.message
      );
      setStatus("error");
    }
  }, []);

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setStatus("idle");
  };

  return (
    <div className={isChat ? "page is-chat" : "page"}>
      <div className="bg-glow" aria-hidden="true" />
      <ScrollTop />

      <nav className="nav" aria-label="Navigation principale">
        <Link className="brand" to="/">
          <span aria-hidden="true">🌿</span> PlantDoctor
        </Link>
        <div className="nav-links">
          <NavLink to="/" end>Accueil</NavLink>
          <NavLink to="/analyse">Analyse</NavLink>
          <NavLink to="/assistant">Assistant</NavLink>
        </div>
        <Link className="btn btn-lime btn-sm nav-cta" to="/analyse">Analyser</Link>
      </nav>

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/analyse"
            element={
              <Analyse
                file={file}
                preview={preview}
                status={status}
                result={result}
                error={error}
                analyze={analyze}
                reset={reset}
              />
            }
          />
          <Route
            path="/assistant"
            element={<Chat diagnostic={status === "done" ? result : null} />}
          />
          <Route
            path="*"
            element={
              <header className="page-head">
                <h1>Page introuvable</h1>
                <p><Link className="inline-link" to="/">Retour à l'accueil</Link></p>
              </header>
            }
          />
        </Routes>
      </main>

      {!isChat && (
        <footer className="foot">MobileNetV2 · PlantVillage · PlantDoc. Les résultats sont indicatifs.</footer>
      )}
    </div>
  );
}