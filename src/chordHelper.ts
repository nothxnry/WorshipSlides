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

export function parseChordProFileText(rawCho: string): {
  title: string;
  artist: string;
  key: string;
  ccliNumber: string;
  copyright: string;
  lyrics: string;
} {
  const titleMatch = rawCho.match(/\{(?:title|t)\s*:\s*([^}]+)\}/i);
  const artistMatch = rawCho.match(/\{(?:artist|subtitle|st)\s*:\s*([^}]+)\}/i);
  const keyMatch = rawCho.match(/\{(?:key|k)\s*:\s*([A-G][#b]?m?)\}/i);
  const ccliMatch = rawCho.match(/\{ccli\s*:\s*([^}]+)\}/i);
  const copyMatch = rawCho.match(/\{copyright\s*:\s*([^}]+)\}/i);

  const cleanedLyrics = rawCho
    .replace(/\{(?:title|t|subtitle|st|artist|key|k|tempo|time|ccli|copyright)\s*:[^}]*\}\r?\n?/gi, '')
    .replace(/\{(?:start_of_chorus|soc)\}/gi, '[Chorus]')
    .replace(/\{(?:end_of_chorus|eoc)\}/gi, '')
    .replace(/\{(?:start_of_verse|sov)[^}]*\}/gi, '[Verse]')
    .replace(/\{(?:end_of_verse|eov)\}/gi, '')
    .replace(/\{(?:start_of_bridge|sob)\}/gi, '[Bridge]')
    .replace(/\{(?:end_of_bridge|eob)\}/gi, '')
    .replace(/\{(?:comment|c)\s*:\s*([^}]+)\}/gi, '[$1]')
    .trim();

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    artist: artistMatch ? artistMatch[1].trim() : '',
    key: keyMatch ? keyMatch[1].trim() : detectFirstChordKey(cleanedLyrics),
    ccliNumber: ccliMatch ? ccliMatch[1].replace(/\D/g, '') : '',
    copyright: copyMatch ? copyMatch[1].trim() : '',
    lyrics: cleanedLyrics,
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


const GEMINI_API_KEY_STORAGE = 'ws_gemini_api_key_v1';

export function getSavedGeminiApiKey(): string {
  try {
    return localStorage.getItem(GEMINI_API_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setSavedGeminiApiKey(key: string): void {
  try {
    localStorage.setItem(GEMINI_API_KEY_STORAGE, (key || '').trim());
  } catch {
    // Ignore storage errors
  }
}

export async function generateAiChordsForSong(
  title: string,
  artist: string,
  targetKey: string,
  rawLyrics: string
): Promise<string> {
  const apiKey = getSavedGeminiApiKey();
  if (!apiKey) {
    throw new Error('Add your free Google AI Studio API key in Settings → General first.');
  }
  const cleanLyrics = stripChordsFromText(rawLyrics || '').trim();
  if (!cleanLyrics) {
    throw new Error('Add or Auto-Fill the song lyrics first.');
  }
  const keyLabel = (targetKey || 'G').trim();

  const prompt = [
    `You are an expert worship music director creating a ChordPro chord chart.`,
    `Song Title: "${title || 'Worship Song'}"${artist ? ` by "${artist}"` : ''}.`,
    `Target Musical Key: ${keyLabel}.`,
    `Task: Insert accurate ChordPro inline chords in square brackets (e.g. [${keyLabel}], [C2], [Em7], [D/F#]) directly before the exact syllables where chord changes occur for this song.`,
    `Strict Rules:`,
    `1. Do NOT change, add, or remove any words or line breaks from the lyrics below.`,
    `2. Keep existing section tags like [Verse 1], [Chorus], [Bridge] untouched.`,
    `3. Return ONLY the ChordPro lyrics text—no markdown code fences, no intro, no explanation.`,
    ``,
    `Lyrics:`,
    cleanLyrics,
  ].join('\n');

  const endpoint = `https://googleapis.com{encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const msg = errData?.error?.message || `API error (${res.status})`;
    throw new Error(msg);
  }

  const data = await res.json();
  const outputText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleanedOutput = outputText
    .replace(/^```[a-z]*\(\r?\n?/i, '') .replace(/\r\)?\n?```$/i, '')
    .trim();

  if (!cleanedOutput || !hasChordProMarkup(cleanedOutput)) {
    throw new Error('AI did not return valid chords—try again or check your API key.');
  }

  return cleanedOutput;
}
