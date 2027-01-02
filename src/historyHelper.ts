export interface ProjectionLogEntry {
  id: string;
  songId?: string;
  title: string;
  artist?: string;
  ccliNumber?: string;
  copyright?: string;
  source: string;
  timestamp: number;
}

export interface SongLicenseMeta {
  ccliNumber: string;
  copyright: string;
}

const HISTORY_STORAGE_KEY = 'ws_projection_history_v1';
const LICENSES_STORAGE_KEY = 'ws_song_licenses_v1';
const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;

export function getSongLicenses(): Record<string, SongLicenseMeta> {
  try {
    const raw = localStorage.getItem(LICENSES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function setSongLicense(songKey: string, meta: SongLicenseMeta): void {
  if (!songKey) return;
  try {
    const current = getSongLicenses();
    current[songKey] = {
      ccliNumber: meta.ccliNumber || '',
      copyright: meta.copyright || '',
    };
    localStorage.setItem(LICENSES_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

export function getProjectionHistory(): ProjectionLogEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: ProjectionLogEntry[] = JSON.parse(raw);
    const cutoff = Date.now() - TWO_YEARS_MS;
    return parsed.filter((entry) => entry && entry.timestamp >= cutoff);
  } catch {
    return [];
  }
}

export function logSongProjection(song: any, source = 'Single Song'): void {
  if (!song || !song.title) return;
  try {
    const existing = getProjectionHistory();
    const licenses = getSongLicenses();
    const meta = (song.id && licenses[song.id]) || licenses[song.title] || {};

    const entry: ProjectionLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      songId: song.id ? String(song.id) : undefined,
      title: song.title,
      artist: song.artist || '',
      ccliNumber: song.ccli_number || song.ccliNumber || meta.ccliNumber || '',
      copyright: song.copyright || meta.copyright || '',
      source,
      timestamp: Date.now(),
    };

    const updated = [entry, ...existing];
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearProjectionHistory(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
