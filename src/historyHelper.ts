export interface ProjectionLogEntry {
  id: string;
  songId: string;
  title: string;
  artist?: string;
  ccliNumber?: string;
  copyright?: string;
  source: string;
  timestamp: number;
}

export interface SongLicenseMeta {
  ccliNumber?: string;
  copyright?: string;
}

const STORAGE_KEY = 'ws_projection_history_v1';
const LICENSE_KEY = 'ws_song_licenses_v1';
const TWO_YEARS_MS = 730 * 24 * 60 * 60 * 1000;

export function getSongLicenses(): Record<string, SongLicenseMeta> {
  try {
    const raw = JSON.parse(localStorage.getItem(LICENSE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function setSongLicense(songId: string, meta: SongLicenseMeta) {
  const all = getSongLicenses();
  all[songId] = {
    ccliNumber: (meta.ccliNumber || '').trim(),
    copyright: (meta.copyright || '').trim(),
  };
  localStorage.setItem(LICENSE_KEY, JSON.stringify(all));
}

export function getProjectionHistory(): ProjectionLogEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const cutoff = Date.now() - TWO_YEARS_MS;
    const valid = raw.filter((item: any) => item && typeof item.timestamp === 'number' && item.timestamp >= cutoff);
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
  const licenses = getSongLicenses();
  const now = Date.now();
  const cutoff = now - TWO_YEARS_MS;

  const newEntries: ProjectionLogEntry[] = songsToLog.map((s, idx) => {
    const meta = (s.id && licenses[s.id]) || licenses[s.title] || {};
    return {
      id: `${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      songId: s.id || s.title,
      title: s.title,
      artist: s.artist || '',
      ccliNumber: meta.ccliNumber || '',
      copyright: meta.copyright || '',
      source: sourceName || 'Single Song',
      timestamp: now,
    };
  });

  const combined = [...newEntries, ...existing].filter((item) => item.timestamp >= cutoff);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(combined.slice(0, 2000)));
  }
}

export function clearProjectionHistory() {
  localStorage.removeItem(STORAGE_KEY);
}
