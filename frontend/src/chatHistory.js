// Historique des conversations, stocké dans le navigateur (localStorage).
// Chaque conversation : { id, date, updated, title, diagnostic, messages }

const STORAGE_KEY = "plant-chat-history-v1";
export const MAX_SESSIONS = 30;

export function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(data)
      ? data.filter((s) => s && typeof s.id === "string" && Array.isArray(s.messages))
      : [];
  } catch {
    return [];
  }
}

export function saveHistory(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* stockage plein ou désactivé : on ignore */
  }
}

export function titleOf(d) {
  if (!d) return "Question générale";
  if (!d.fiable) return "Photo à confiance faible";
  return d.etat === "Malade" ? `${d.plante} : ${d.maladie}` : `${d.plante} saine`;
}

// Regroupe les conversations comme ChatGPT : Aujourd'hui, Hier, 7 derniers jours, Plus ancien
export function groupByDay(list, now = Date.now()) {
  const startOfDay = (t) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const today = startOfDay(now);
  const groups = [];
  for (const s of list) {
    const days = Math.round((today - startOfDay(s.updated ?? s.date)) / 86400000);
    const label =
      days <= 0 ? "Aujourd'hui" : days === 1 ? "Hier" : days <= 7 ? "7 derniers jours" : "Plus ancien";
    let g = groups.find((x) => x.label === label);
    if (!g) {
      g = { label, items: [] };
      groups.push(g);
    }
    g.items.push(s);
  }
  return groups;
}