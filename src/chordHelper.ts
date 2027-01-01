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

const KEY_FAMILIES: Record<string, { I: string; IV: string; V: string; vi: string }> = {
  C:  { I: 'C',  IV: 'F',  V: 'G',  vi: 'Am' },
  'C#': { I: 'C#', IV: 'F#', V: 'G#', vi: 'A#m' },
  Db: { I: 'Db', IV: 'Gb', V: 'Ab', vi: 'Bbm' },
  D:  { I: 'D',  IV: 'G',  V: 'A',  vi: 'Bm' },
  Eb: { I: 'Eb', IV: 'Ab', V: 'Bb', vi: 'Cm' },
  E:  { I: 'E',  IV: 'A',  V: 'B',  vi: 'C#m' },
  F:  { I: 'F',  IV: 'Bb', V: 'C',  vi: 'Dm' },
  'F#': { I: 'F#', IV: 'B',  V: 'C#', vi: 'D#m' },
  Gb: { I: 'Gb', IV: 'Cb', V: 'Db', vi: 'Ebm' },
  G:  { I: 'G',  IV: 'C',  V: 'D',  vi: 'Em' },
  Ab: { I: 'Ab', IV: 'Db', V: 'Eb', vi: 'Fm' },
  A:  { I: 'A',  IV: 'D',  V: 'E',  vi: 'F#m' },
  Bb: { I: 'Bb', IV: 'Eb', V: 'F',  vi: 'Gm' },
  B:  { I: 'B',  IV: 'E',  V: 'F#', vi: 'G#m' },
};

function generateFallbackChords(rawLyrics: string, rawKey: string): string {
  const cleanedKey = (rawKey || '').trim().replace(/m(in|ajor)?$/i, '');
  const normalizedKey = cleanedKey.charAt(0).toUpperCase() + cleanedKey.slice(1);
  const fam = KEY_FAMILIES[normalizedKey] || KEY_FAMILIES['G'];

  const cleanText = stripChordsFromText(rawLyrics);
  const lines = cleanText.split('\r\n').join('\n').split('\n');
  let sectionType: 'verse' | 'chorus' | 'bridge' = 'verse';
  let lineInSection = 0;

  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        lineInSection = 0;
        return '';
      }
      if (/^\[.*\]$/.test(trimmed) || /^(verse|chorus|pre-?chorus|bridge|tag|outro|intro)\s*\d*:?$/i.test(trimmed)) {
        const lower = trimmed.toLowerCase();
        if (lower.includes('chorus')) sectionType = 'chorus';
        else if (lower.includes('bridge')) sectionType = 'bridge';
        else sectionType = 'verse';
        lineInSection = 0;
        return trimmed;
      }

      const progression =
        sectionType === 'chorus'
          ? [fam.IV, fam.I, fam.V, fam.vi]
          : sectionType === 'bridge'
          ? [fam.vi, fam.IV, fam.I, fam.V]
          : [fam.I, fam.V, fam.vi, fam.IV];

      const c1 = progression[(lineInSection * 2) % progression.length];
      const c2 = progression[(lineInSection * 2 + 1) % progression.length];
      lineInSection += 1;

      const words = trimmed.split(/\s+/);
      if (words.length <= 2) return `[${c1}]${trimmed}`;
      const mid = Math.ceil(words.length / 2);
      return `[${c1}]${words.slice(0, mid).join(' ')} [${c2}]${words.slice(mid).join(' ')}`;
    })
    .join('\n');
}

export async function lookupAndTransposeSongChords(
  title: string,
  artist: string,
  targetKey: string,
  existingLyrics: string
): Promise<{ lyrics: string; source: 'database' | 'generated'; detectedOriginalKey?: string }> {
  const cleanTitle = (title || '').trim();
  const cleanArtist = (artist || '').trim();
  const desiredKey = (targetKey || '').trim();

  if (cleanTitle) {
    try {
      const q = encodeURIComponent(`${cleanTitle} ${cleanArtist} extension:cho`.trim());
      const res = await fetch(`https://github.com{q}&per_page=3`, {
        headers: { Accept: 'application/vnd.github.v3+json' },
      });
      if (res.ok) {
        const data = await res.json();
        const firstItem = data?.items?.[0];
        if (firstItem?.html_url) {
          const rawUrl = firstItem.html_url
            .replace('https://github.com', 'https://githubusercontent.com')
            .replace('/blob/', '/');
          const fileRes = await fetch(rawUrl);
          if (fileRes.ok) {
            const choText = await fileRes.text();
            const keyMatch = choText.match(/\{(?:key|k)\s*:\s*([A-G][#b]?m?)\}/i);
            const origKey = keyMatch ? keyMatch[1] : desiredKey;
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
              const transposed = desiredKey
                ? transposeChordProLyrics(cleanedCho, origKey, desiredKey)
                : cleanedCho;
              return { lyrics: transposed, source: 'database', detectedOriginalKey: origKey };
            }
          }
        }
      }
    } catch {
      // Fallback if offline or rate-limited
    }
  }

  return {
    lyrics: generateFallbackChords(existingLyrics, desiredKey || 'G'),
    source: 'generated',
  };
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
