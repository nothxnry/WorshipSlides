export interface ProjectionLogEntry {
  id: string;
  songId: string;
  title: string;
  artist?: string;
  source: string; // Setlist name or "Single Song"
  timestamp: number;
}

const STORAGE_KEY = "ws_projection_history_v1";
const TWO_YEARS_MS = 730 * 24 * 60 * 60 * 1000;

export function getProjectionHistory(): ProjectionLogEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    const cutoff = Date.now() - TWO_YEARS_MS;
    const valid = raw.filter(
      (item: any) =>
        item && typeof item.timestamp === "number" && item.timestamp >= cutoff
    );
    if (valid.length !== raw.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

export function logProjectedSongs(
  songsToLog: Array<{ id?: string; title: string; artist?: string }>,
  sourceName: string
) {
  if (!songsToLog || songsToLog.length === 0) return;
  const existing = getProjectionHistory();
  const now = Date.now();
  const cutoff = now - TWO_YEARS_MS;

  const newEntries: ProjectionLogEntry[] = songsToLog.map((s, idx) => ({
    id: `${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    songId: s.id || s.title,
    title: s.title,
    artist: s.artist || "",
    source: sourceName || "Single Song",
    timestamp: now,
  }));

  const combined = [...newEntries, ...existing].filter(
    (item) => item.timestamp >= cutoff
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
  } catch {
    // Trim oldest entries if storage quota is reached
    localStorage.setItem(STORAGE_KEY, JSON.stringify(combined.slice(0, 2000)));
  }
}

export function clearProjectionHistory() {
  localStorage.removeItem(STORAGE_KEY);
}
