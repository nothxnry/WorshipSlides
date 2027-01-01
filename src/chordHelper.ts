const CHORD_TOKEN_REGEX = /\[([A-G][#b]?(?:m|maj|min|sus|dim|aug|add)?[0-9]*(?:\/[A-G][#b]?)?)\]/g;

const SHARP_SCALE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_SCALE  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm']);

function noteToIndex(note: string): number {
  const clean = note.charAt(0).toUpperCase() + note.slice(1);
  const sIdx = SHARP_SCALE.indexOf(clean);
  if (sIdx !== -1) return sIdx;
  const fIdx = FLAT_SCALE.indexOf(clean);
  return fIdx !== -1 ? fIdx : 0;
}

export function transposeChordToken(chord: string, semitones: number, useFlats: boolean): string {
  const shift = ((semitones % 12) + 12) % 12;
  if (shift === 0) return chord;
  const scale = useFlats ? FLAT_SCALE : SHARP_SCALE;

  return chord.replace(/([A-G][#b]?)/g, (match) => {
    const idx = noteToIndex(match);
    return scale[(idx + shift) % 12];
  });
}

export function detectFirstChordKey(text: string): string {
  CHORD_TOKEN_REGEX.lastIndex = 0;
  const m = CHORD_TOKEN_REGEX.exec(text || '');
  if (!m) return '';
  const rootMatch = m[1].match(/^([A-G][#b]?)/);
  return rootMatch ? rootMatch[1] : '';
}

export function transposeChordProLyrics(text: string, fromKey: string, toKey: string): string {
  if (!text || !fromKey || !toKey) return text;
  const cleanFrom = fromKey.trim().replace(/m(in|ajor)?$/i, '');
  const cleanTo = toKey.trim().replace(/m(in|ajor)?$/i, '');
  const semitones = noteToIndex(cleanTo) - noteToIndex(cleanFrom);
  const useFlats = FLAT_KEYS.has(toKey.trim().charAt(0).toUpperCase() + toKey.trim().slice(1));

  return text.replace(CHORD_TOKEN_REGEX, (_, chordBody) => {
    return `[${transposeChordToken(chordBody, semitones, useFlats)}]`;
  });
}

export function stripChordsFromText(text: string): string {
  if (!text) return '';
  return text
    .replace(CHORD_TOKEN_REGEX, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^ +/gm, '');
}

export function hasChordProMarkup(text: string): boolean {
  if (!text) return false;
  CHORD_TOKEN_REGEX.lastIndex = 0;
  return CHORD_TOKEN_REGEX.test(text);
}

export async function lookupAndTransposeSongChords(
  title: string,
  artist: string,
  targetKey: string,
  existingLyrics: string
): Promise<{ lyrics: string; source: 'transposed' | 'database' | 'not-found' }> {
  const desiredKey = (targetKey || '').trim();

  // 1. If lyrics already contain ChordPro brackets (e.g. pasted from SongSelect), transpose them cleanly
  if (hasChordProMarkup(existingLyrics)) {
    const currentKey = detectFirstChordKey(existingLyrics);
    if (currentKey && desiredKey) {
      return {
        lyrics: transposeChordProLyrics(existingLyrics, currentKey, desiredKey),
        source: 'transposed',
      };
    }
    return { lyrics: existingLyrics, source: 'transposed' };
  }

  // 2. Otherwise look up a verified ChordPro (.cho) chart online (never guess fake chords)
  const cleanTitle = (title || '').trim();
  const cleanArtist = (artist || '').trim();
  if (cleanTitle) {
    try {
      const q = encodeURIComponent(`"${cleanTitle}" ${cleanArtist} extension:cho`.trim());
      const res = await fetch(`https://github.com{q}&per_page=3`, {
        headers: { Accept: 'application/vnd.github.v3+json' },
      });
      if (res.ok) {
        const data = await res.json();
        for (const item of data?.items || []) {
          if (!item?.html_url) continue;
          const rawUrl = item.html_url
            .replace('https://github.com', 'https://githubusercontent.com')
            .replace('/blob/', '/');
          const fileRes = await fetch(rawUrl);
          if (!fileRes.ok) continue;
          const choText = await fileRes.text();
          if (!choText.toLowerCase().includes(cleanTitle.toLowerCase())) continue;

          const keyMatch = choText.match(/\{(?:key|k)\s*:\s*([A-G][#b]?m?)\}/i);
          const cleanedCho = choText
            .replace(/\{(?:title|t|subtitle|st|artist|key|k|tempo|time|ccli|copyright)\s*:[^}]*\}\r?\n?/gi, '')
            .replace(/\{(?:start_of_chorus|soc)\}/gi, '[Chorus]')
            .replace(/\{(?:end_of_chorus|eoc)\}/gi, '')
            .replace(/\{(?:start_of_verse|sov)[^}]*\}/gi, '[Verse]')
            .replace(/\{(?:end_of_verse|eov)\}/gi, '')
            .replace(/\{(?:start_of_bridge|sob)\}/gi, '[Bridge]')
            .replace(/\{(?:end_of_bridge|eob)\}/gi, '')
            .replace(/\{comment\s*:\s*([^}]+)\}/gi, '[$1]')
            .trim();

          if (hasChordProMarkup(cleanedCho)) {
            const origKey = keyMatch ? keyMatch[1] : detectFirstChordKey(cleanedCho);
            const transposed = origKey && desiredKey
              ? transposeChordProLyrics(cleanedCho, origKey, desiredKey)
              : cleanedCho;
            return { lyrics: transposed, source: 'database' };
          }
        }
      }
    } catch {
      // Ignore network issues
    }
  }

  return { lyrics: existingLyrics, source: 'not-found' };
}

export function renderChordProHtml(text: string): string {
  if (!text) return '';
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return text
    .split('\n')
    .map((line) => {
      CHORD_TOKEN_REGEX.lastIndex = 0;
      if (!CHORD_TOKEN_REGEX.test(line)) {
        return `<div style="min-height:1.3em;">${esc(line) || '&nbsp;'}</div>`;
      }

      CHORD_TOKEN_REGEX.lastIndex = 0;
      let lastIdx = 0;
      let match: RegExpExecArray | null;
      const segments: Array<{ chord: string; lyric: string }> = [];

      match = CHORD_TOKEN_REGEX.exec(line);
      if (match && match.index > 0) {
        segments.push({ chord: '', lyric: line.slice(0, match.index) });
      }

      while (match) {
        const chord = match[1];
        const startOfLyric = match.index + match[0].length;
        const nextMatch = CHORD_TOKEN_REGEX.exec(line);
        const endOfLyric = nextMatch ? nextMatch.index : line.length;
        const lyric = line.slice(startOfLyric, endOfLyric);
        segments.push({ chord, lyric });
        lastIdx = endOfLyric;
        match = nextMatch;
      }

      if (segments.length === 0 && lastIdx < line.length) {
        segments.push({ chord: '', lyric: line.slice(lastIdx) });
      }

      const cellsHtml = segments
        .map(
          (seg) => `
          <span style="display:inline-flex;flex-direction:column;align-items:flex-start;vertical-align:bottom;margin-right:0.04em;">
            <span style="font-size:0.56em;font-weight:800;color:#FBBF24;line-height:1.15;min-height:1.15em;letter-spacing:0.01em;padding-right:0.25em;">${esc(seg.chord) || '&nbsp;'}</span>
            <span style="line-height:1.25;white-space:pre;">${esc(seg.lyric) || '&nbsp;'}</span>
          </span>`
        )
        .join('');

      return `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;margin-bottom:0.28em;">${cellsHtml}</div>`;
    })
    .join('');
}
