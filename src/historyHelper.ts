// @ts-ignore
import { supabase } from './supabase';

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

const HISTORY_KEY = 'ws_projection_history_v1';
const LICENSES_KEY = 'ws_song_licenses_v1';
const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;

export function getSongLicenses(): Record<string, SongLicenseMeta> {
  try {
    const raw = localStorage.getItem(LICENSES_KEY);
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
      ccliNumber: (meta.ccliNumber || '').trim(),
      copyright: (meta.copyright || '').trim(),
    };
    localStorage.setItem(LICENSES_KEY, JSON.stringify(current));

    if (/^[0-9a-f-]{36}$/i.test(songKey)) {
      supabase
        .from('songs')
        .update({
          ccli_number: (meta.ccliNumber || '').trim(),
          copyright: (meta.copyright || '').trim(),
        })
        .eq('id', songKey)
        .then(() => {});
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function syncLicensesFromSongs(songs: any[]): void {
  if (!Array.isArray(songs)) return;
  try {
    const current = getSongLicenses();
    let changed = false;
    songs.forEach((s) => {
      if (s?.id && (s.ccli_number || s.copyright)) {
        const existing = current[s.id] || { ccliNumber: '', copyright: '' };
        if (existing.ccliNumber !== (s.ccli_number || '') || existing.copyright !== (s.copyright || '')) {
          current[s.id] = {
            ccliNumber: s.ccli_number || '',
            copyright: s.copyright || '',
          };
          changed = true;
        }
      }
    });
    if (changed) {
      localStorage.setItem(LICENSES_KEY, JSON.stringify(current));
    }
  } catch {
    // Ignore storage errors
  }
}

export function getProjectionHistory(): ProjectionLogEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: ProjectionLogEntry[] = JSON.parse(raw);
    const cutoff = Date.now() - TWO_YEARS_MS;
    const valid = parsed.filter((item) => item.timestamp >= cutoff);
    if (valid.length !== parsed.length) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

export async function syncProjectionHistoryFromCloud(userId?: string): Promise<ProjectionLogEntry[]> {
  const local = getProjectionHistory();
  if (!userId) return local;
  try {
    const twoYearsAgoIso = new Date(Date.now() - TWO_YEARS_MS).toISOString();
    const { data, error } = await supabase
      .from('projection_history')
      .select('*')
      .eq('user_id', userId)
      .gte('projected_at', twoYearsAgoIso)
      .order('projected_at', { ascending: false })
      .limit(1000);

    if (!error && Array.isArray(data)) {
      const cloudEntries: ProjectionLogEntry[] = data.map((row: any) => ({
        id: row.id,
        songId: row.song_id || '',
        title: row.title || 'Untitled Song',
        artist: row.artist || '',
        ccliNumber: row.ccli_number || '',
        copyright: row.copyright || '',
        source: row.source || 'Single Song',
        timestamp: new Date(row.projected_at).getTime(),
      }));
      localStorage.setItem(HISTORY_KEY, JSON.stringify(cloudEntries));
      return cloudEntries;
    }
  } catch {
    // Offline fallback to local cache
  }
  return local;
}

export function logProjectedSongs(songs: any[], source: string, userId?: string): void {
  if (!Array.isArray(songs) || songs.length === 0) return;
  try {
    const now = Date.now();
    const existing = getProjectionHistory();
    const licenses = getSongLicenses();

    const newEntries: ProjectionLogEntry[] = songs.map((s, idx) => {
      const meta = (s.id && licenses[s.id]) || licenses[s.title] || { ccliNumber: '', copyright: '' };
      return {
        id: `${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        songId: s.id,
        title: s.title || 'Untitled Song',
        artist: s.artist || '',
        ccliNumber: s.ccli_number || meta.ccliNumber || '',
        copyright: s.copyright || meta.copyright || '',
        source,
        timestamp: now,
      };
    });

    const combined = [...newEntries, ...existing];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(combined));

    if (userId) {
      const rows = newEntries.map((e) => ({
        user_id: userId,
        song_id: e.songId || '',
        title: e.title,
        artist: e.artist || '',
        ccli_number: e.ccliNumber || '',
        copyright: e.copyright || '',
        source: e.source,
        projected_at: new Date(e.timestamp).toISOString(),
      }));
      supabase.from('projection_history').insert(rows).then(() => {});
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearProjectionHistory(userId?: string): void {
  localStorage.removeItem(HISTORY_KEY);
  if (userId) {
    supabase.from('projection_history').delete().eq('user_id', userId).then(() => {});
  }
}
