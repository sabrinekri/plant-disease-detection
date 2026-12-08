
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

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

export default function Chat({ diagnostic }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const listRef = useRef(null);
  const convId = useRef(0);

  // Nouvelle analyse = nouvelle conversation
  const diagKey = diagnostic
    ? `${diagnostic.plante}|${diagnostic.maladie}|${diagnostic.confiance}`
    : "";

  const newConversation = () => {
    convId.current += 1;
    setMessages([]);
    setError(null);
    setLoading(false);
    setInput("");
  };

  useEffect(() => {
    newConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagKey]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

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
          messages: next,
          diagnostic,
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

  const suggestions = !diagnostic
    ? SUGGESTIONS_GENERAL
    : diagnostic.fiable === false
    ? SUGGESTIONS_GENERAL
    : diagnostic.etat === "Malade"
    ? SUGGESTIONS_MALADE
    : SUGGESTIONS_SAINE;

  const sujet = diagnostic?.fiable
    ? diagnostic.etat === "Malade"
      ? `${diagnostic.plante} : ${diagnostic.maladie}`
      : `${diagnostic.plante} saine`
    : null;

  const empty = messages.length === 0 && !loading;

  return (
    <section className="chat" aria-label="Assistant">
      <div className="chat-bar">
        <div className="chat-title">
          <span className="orb orb-sm" aria-hidden="true" />
          <div>
            <strong>Assistant</strong>
            <span>
              {sujet ? `Diagnostic : ${sujet}` : "Questions générales"}
            </span>
          </div>
        </div>

        <button
          className="btn btn-ghost btn-sm"
          onClick={newConversation}
          disabled={empty && !error}
        >
          + Nouvelle conversation
        </button>
      </div>

      <div className="chat-scroll" ref={listRef} aria-live="polite">
        <div className="chat-inner">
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

              {!diagnostic && (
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
                  Grok rédige une réponse…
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
  );
}
