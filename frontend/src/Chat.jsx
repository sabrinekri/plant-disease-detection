import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  MAX_SESSIONS,
  groupByDay,
  loadHistory,
  saveHistory,
  titleOf,
} from "./chatHistory.js";
import "./chat-history.css";

// Backend Hugging Face
const API = (
  import.meta.env.VITE_API_URL ||
  "https://sabrinekk-plant-api.hf.space"
).replace(/\/$/, "");

const SUGGESTIONS_MALADE = [
  "Comment traiter cette maladie ?",
  "Est-ce contagieux pour mes autres plantes ?",
  "Comment éviter qu'elle revienne ?",
];

const SUGGESTIONS_SAINE = [
  "Comment garder cette plante en bonne santé ?",
  "Quelles maladies la menacent le plus ?",
];

const SUGGESTIONS_GENERAL = [
  "Comment reconnaître le mildiou ?",
  "Quelle photo donne le meilleur diagnostic ?",
];

const isMobile = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 820px)").matches;

export default function Chat({ diagnostic }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // --- Historique ---
  const [history, setHistory] = useState(loadHistory);
  const [sideOpen, setSideOpen] = useState(() => !isMobile());
  const [activeId, setActiveId] = useState(null);
  // Quand on rouvre une ancienne conversation, on utilise SON diagnostic
  const [override, setOverride] = useState(null);

  const listRef = useRef(null);
  const convId = useRef(0);
  const sessionId = useRef(null);
  const skipSave = useRef(false);

  const activeDiag = override ? override.diagnostic : diagnostic;

  // Nouvelle analyse = nouvelle conversation (l'ancienne reste dans l'historique)
  const diagKey = diagnostic
    ? `${diagnostic.plante}|${diagnostic.maladie}|${diagnostic.confiance}`
    : "";

  const newConversation = () => {
    convId.current += 1; // ignore une réponse encore en route
    sessionId.current = null;
    setActiveId(null);
    setOverride(null);
    setMessages([]);
    setError(null);
    setLoading(false);
    setInput("");
  };

  useEffect(() => {
    newConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagKey]);

  // Sauvegarde automatique de la conversation en cours
  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    if (messages.length === 0) return;

    if (!sessionId.current) {
      sessionId.current = String(Date.now());
      setActiveId(sessionId.current);
    }
    const id = sessionId.current;

    setHistory((h) => {
      const old = h.find((s) => s.id === id);
      const session = {
        id,
        date: old ? old.date : Date.now(),
        updated: Date.now(),
        title: titleOf(activeDiag),
        diagnostic: activeDiag ?? null,
        messages,
      };
      return [session, ...h.filter((s) => s.id !== id)].slice(0, MAX_SESSIONS);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const openSession = (s) => {
    convId.current += 1;
    skipSave.current = true; // ouvrir ne doit pas modifier la date
    sessionId.current = s.id;
    setActiveId(s.id);
    setOverride({ diagnostic: s.diagnostic ?? null });
    setMessages(s.messages);
    setError(null);
    setLoading(false);
    setInput("");
    if (isMobile()) setSideOpen(false);
  };

  const startNew = () => {
    newConversation();
    if (isMobile()) setSideOpen(false);
  };

  const removeSession = (id) => {
    setHistory((h) => h.filter((s) => s.id !== id));
    if (sessionId.current === id) newConversation();
  };

  const clearAll = () => {
    if (!window.confirm("Effacer tout l'historique des conversations ?")) return;
    setHistory([]);
    newConversation();
  };

  const send = async (text) => {
    const content = text.trim();
    if (!content || loading) return;

    const next = [...messages, { role: "user", content }];

    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);

    const id = convId.current;

    try {
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: next.slice(-30), // le backend accepte 30 messages au maximum
          diagnostic: activeDiag,
        }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));

        throw new Error(
          typeof j.detail === "string"
            ? j.detail
            : `Erreur serveur (${res.status}).`
        );
      }

      const data = await res.json();

      if (id === convId.current) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: data.reply || "Aucune réponse reçue.",
          },
        ]);
      }
    } catch (e) {
      console.error("Erreur chatbot :", e);

      if (id === convId.current) {
        setError(
          e instanceof TypeError
            ? "Impossible de contacter le backend Hugging Face. Vérifiez que le Space est actif et que le CORS est configuré."
            : e.message
        );
      }
    } finally {
      if (id === convId.current) {
        setLoading(false);
      }
    }
  };

  const suggestions = !activeDiag
    ? SUGGESTIONS_GENERAL
    : activeDiag.fiable === false
    ? SUGGESTIONS_GENERAL
    : activeDiag.etat === "Malade"
    ? SUGGESTIONS_MALADE
    : SUGGESTIONS_SAINE;

  const sujet = activeDiag?.fiable
    ? activeDiag.etat === "Malade"
      ? `${activeDiag.plante} : ${activeDiag.maladie}`
      : `${activeDiag.plante} saine`
    : null;

  const empty = messages.length === 0 && !loading;
  const groups = groupByDay(history);

  return (
    <div className="chat-layout">
      {sideOpen && (
        <>
          <button
            className="chat-backdrop"
            aria-label="Fermer l'historique"
            onClick={() => setSideOpen(false)}
          />

          <aside className="chat-side" aria-label="Historique des conversations">
            <div className="chat-side-inner">
              <div className="side-head">
                <strong>Historique</strong>
                <button
                  className="side-close"
                  onClick={() => setSideOpen(false)}
                  aria-label="Fermer l'historique"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              <button className="btn btn-ghost btn-sm side-new" onClick={startNew}>
                + Nouvelle conversation
              </button>

              {history.length === 0 ? (
                <p className="history-empty">
                  Vos conversations apparaîtront ici.
                </p>
              ) : (
                groups.map((g) => (
                  <div key={g.label} className="side-group">
                    <div className="side-label">{g.label}</div>
                    <ul className="side-list">
                      {g.items.map((s) => (
                        <li
                          key={s.id}
                          className={
                            s.id === activeId ? "side-item is-active" : "side-item"
                          }
                        >
                          <button
                            className="side-open"
                            onClick={() => openSession(s)}
                            title={s.title}
                          >
                            <span className="side-title">{s.title}</span>
                          </button>
                          <button
                            className="side-del"
                            onClick={() => removeSession(s.id)}
                            aria-label={`Supprimer la conversation ${s.title}`}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}

              {history.length > 0 && (
                <button className="side-clear" onClick={clearAll}>
                  Tout effacer
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      <section className="chat" aria-label="Assistant">
        <div className="chat-bar">
          <div className="chat-bar-left">
            <button
              className="side-toggle"
              onClick={() => setSideOpen((v) => !v)}
              aria-expanded={sideOpen}
              aria-label={sideOpen ? "Masquer l'historique" : "Afficher l'historique"}
              title={sideOpen ? "Masquer l'historique" : "Afficher l'historique"}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="16"
                  rx="3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path d="M9 4v16" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>

            <div className="chat-title">
              <span className="orb orb-sm" aria-hidden="true" />
              <div>
                <strong>Assistant</strong>
                <span>
                  {sujet ? `Diagnostic : ${sujet}` : "Questions générales"}
                </span>
              </div>
            </div>
          </div>

          <button
            className="btn btn-ghost btn-sm"
            onClick={newConversation}
            disabled={empty && !error && !override}
          >
            + Nouvelle conversation
          </button>
        </div>

        <div className="chat-scroll" ref={listRef} aria-live="polite">
          <div className="chat-inner">
            {override && (
              <div className="chat-banner">
                Ancienne conversation : l'assistant garde le contexte de l'analyse d'origine.
              </div>
            )}

            {empty ? (
              <div className="chat-empty">
                <span className="orb" aria-hidden="true" />

                <h2>
                  Bonjour, que voulez-vous savoir sur votre plante ?
                </h2>

                <p>
                  {sujet
                    ? `L'assistant connaît le résultat de l'analyse (${sujet}).`
                    : "Posez une question générale, ou analysez une feuille pour un conseil personnalisé."}
                </p>

                {!activeDiag && (
                  <Link className="btn btn-ghost btn-sm" to="/analyse">
                    Analyser une feuille
                  </Link>
                )}

                <div className="cards">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      className="card-sugg"
                      onClick={() => send(s)}
                      disabled={loading}
                    >
                      <span>{s}</span>
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path
                          d="M5 12h14M13 6l6 6-6 6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((m, i) => (
                  <div key={i} className={`msg msg-${m.role}`}>
                    {m.content}
                  </div>
                ))}

                {loading && (
                  <div className="msg msg-assistant msg-typing">
                    L'assistant rédige une réponse…
                  </div>
                )}
              </>
            )}

            {error && (
              <div className="notice notice-error">
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="chat-foot">
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez une question sur la maladie, le traitement…"
              maxLength={4000}
              aria-label="Votre question"
            />

            <button
              className="send"
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Envoyer"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}