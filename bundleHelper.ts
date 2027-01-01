import { getSongLicenses } from './historyHelper';

export interface WorshipBundle {
  format: 'worshipslides-bundle-v1';
  exportedAt: string;
  setlistTitle: string;
  items: any[];
  embeddedSongs: any[];
}

export function exportWorshipBundle(setlistItem: any, allSongs: any[]): void {
  const licenses = getSongLicenses();
  const referencedSongIds = new Set<string>();

  (setlistItem.song_ids || []).forEach((entry: any) => {
    if (typeof entry === 'string') {
      referencedSongIds.add(entry);
    } else if (entry && typeof entry === 'object' && entry.type === 'song' && entry.id) {
      referencedSongIds.add(entry.id);
    }
  });

  const embeddedSongs = allSongs
    .filter((s) => referencedSongIds.has(s.id))
    .map((s) => {
      const meta = licenses[s.id] || licenses[s.title] || {};
      return {
        id: s.id,
        title: s.title || '',
        artist: s.artist || '',
        key: s.key || '',
        lyrics: s.lyrics || '',
        ccli_number: s.ccli_number || meta.ccliNumber || '',
        copyright: s.copyright || meta.copyright || '',
        default_bg_id: s.default_bg_id || '',
      };
    });

  const cleanItems = (setlistItem.song_ids || []).map((entry: any) => {
    if (entry && typeof entry === 'object') {
      const copy = { ...entry };
      if (typeof copy.audioUrl === 'string' && copy.audioUrl.startsWith('blob:')) {
        delete copy.audioUrl;
      }
      return copy;
    }
    return entry;
  });

  const bundle: WorshipBundle = {
    format: 'worshipslides-bundle-v1',
    exportedAt: new Date().toISOString(),
    setlistTitle: setlistItem.title || 'Sunday Service',
    items: cleanItems,
    embeddedSongs,
  };

  const json = JSON.stringify(bundle, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const safeName = (setlistItem.title || 'WorshipSlides-Service')
    .replace(/[^a-zA-Z0-9-_ ]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'Service'}.worship`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function parseWorshipBundleFile(file: File): Promise<WorshipBundle> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (parsed?.format !== 'worshipslides-bundle-v1' || !Array.isArray(parsed.items)) {
    throw new Error('Invalid .worship service bundle file.');
  }
  return parsed as WorshipBundle;
}
