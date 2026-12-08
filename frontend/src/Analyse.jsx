import { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";

const ACCEPT = "image/jpeg,image/png";

const pct = (v) => `${Math.round(v * 100)} %`;

/* ---------- Appareil photo ---------- */
function Camera({ onCapture }) {
  const videoRef = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stream;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("La caméra n'est pas disponible sur ce navigateur. Importez une photo.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        videoRef.current.srcObject = s;
        setReady(true);
      })
      .catch(() =>
        setError("Accès à la caméra refusé. Autorisez-le dans le navigateur ou importez une photo.")
      );
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const snap = () => {
    const v = videoRef.current;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    c.toBlob(
      (blob) => onCapture(new File([blob], "photo.jpg", { type: "image/jpeg" })),
      "image/jpeg",
      0.92
    );
  };

  if (error) return <p className="notice notice-warn">{error}</p>;

  return (
    <div className="camera">
      <video ref={videoRef} autoPlay playsInline muted />
      <button className="btn btn-primary" onClick={snap} disabled={!ready}>
        Prendre la photo
      </button>
    </div>
  );
}

/* ---------- Zone d'import ---------- */
function Dropzone({ onFile }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef(null);

  const pick = (file) => {
    if (file && /^image\/(jpeg|png)$/.test(file.type)) onFile(file);
  };

  return (
    <div
      className={`dropzone ${over ? "is-over" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        pick(e.dataTransfer.files[0]);
      }}
    >
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <path
          d="M52 8C26 8 12 22 12 40c0 4 1 8 3 11 2-14 12-24 26-30-10 8-17 17-20 31 3 1 6 2 9 2 18 0 30-14 30-46z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
      <p className="dz-title">Déposez la photo d'une feuille</p>
      <p className="dz-hint">JPG ou PNG. Feuille seule, bien éclairée, au centre de l'image.</p>
      <button className="btn btn-primary" onClick={() => inputRef.current.click()}>
        Choisir un fichier
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => pick(e.target.files[0])}
      />
    </div>
  );
}

/* ---------- Résultat ---------- */
function Result({ data }) {
  const malade = data.etat === "Malade";
  return (
    <div className="result">
      {!data.fiable ? (
        <div className="notice notice-warn">
          <strong>Confiance faible ({pct(data.confiance)}).</strong> Reprenez la photo : feuille
          seule, bien éclairée, au centre de l'image.
        </div>
      ) : (
        <>
          <div className={`verdict ${malade ? "is-sick" : "is-healthy"}`}>
            <span className="verdict-label">{malade ? "Maladie prédite" : "Feuille saine"}</span>
            <span className="verdict-name">{malade ? data.maladie : data.plante}</span>
          </div>
          <dl className="facts">
            <div>
              <dt>Plante</dt>
              <dd>{data.plante}</dd>
            </div>
            <div>
              <dt>État</dt>
              <dd>{data.etat}</dd>
            </div>
            <div>
              <dt>Confiance</dt>
              <dd>{pct(data.confiance)}</dd>
            </div>
          </dl>
        </>
      )}

      <h3 className="subtitle">Les 3 prédictions les plus probables</h3>
      <ul className="bars">
        {data.top3.map((t) => (
          <li key={t.label}>
            <div className="bar-head">
              <span>{t.label}</span>
              <span>{pct(t.prob)}</span>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-valuenow={Math.round(t.prob * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="bar-fill" style={{ width: `${Math.max(t.prob * 100, 1)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Page Analyse ---------- */
export default function Analyse({ file, preview, status, result, error, analyze, reset }) {
  const [source, setSource] = useState("import"); // import | camera

  return (
    <>
      <header className="page-head">
        <h1>Analysez une feuille</h1>
        <p>Envoyez une photo, le modèle identifie la plante et la maladie en quelques secondes.</p>
      </header>

      <div className="grid">
        <section className="glass panel" aria-label="Photo">
          <h2 className="panel-title">1. Votre photo</h2>
          {!file && (
            <>
              <div className="tabs" role="tablist">
                {[
                  ["import", "Importer"],
                  ["camera", "Caméra"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={source === id}
                    className={source === id ? "tab is-active" : "tab"}
                    onClick={() => setSource(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {source === "import" ? <Dropzone onFile={analyze} /> : <Camera onCapture={analyze} />}
            </>
          )}

          {file && (
            <div className="photo">
              <div className={`photo-frame ${status === "loading" ? "is-scanning" : ""}`}>
                <img src={preview} alt="Feuille analysée" />
              </div>
              <button className="btn btn-ghost" onClick={reset} disabled={status === "loading"}>
                Analyser une autre photo
              </button>
            </div>
          )}
        </section>

        <section className="glass panel" aria-label="Résultat" aria-live="polite">
          <h2 className="panel-title">2. Le diagnostic</h2>
          {status === "idle" && (
            <p className="empty">Le diagnostic s'affichera ici dès que vous aurez fourni une photo.</p>
          )}
          {status === "loading" && <p className="empty">Analyse de la feuille en cours…</p>}
          {status === "error" && (
            <div className="notice notice-error">
              <strong>Analyse impossible.</strong> {error}
            </div>
          )}
          {status === "done" && result && (
            <>
              <Result data={result} />
              <Link className="btn btn-lime next-cta" to="/assistant">
                Demander conseil à l'assistant
              </Link>
            </>
          )}
        </section>
      </div>
    </>
  );
}