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

const OFFLINE_CHORD_BANK: Record<string, { baseKey: string; lyrics: string }> = {
  'amazing grace': {
    baseKey: 'G',
    lyrics: `[Verse 1]
A[G]mazing grace, how [C]sweet the [G]sound
That saved a wretch like [D]me
I [G]once was lost, but [C]now am [G]found
Was blind, but [D]now I [G]see`,
  },
  'goodness of god': {
    baseKey: 'G',
    lyrics: `[Verse 1]
I love You, [G]Lord, oh Your [C]mercy never [G]fails me
All my [D/F#]days I've been [Em]held in Your [C]hands [D]
From the moment that I [Em]wake up until I [C]lay my head
I will [G]sing of the [D]goodness of [G]God

[Chorus]
All my [C]life You have been [G]faithful
All my [C]life You have been [G]so, so [D]good
With every [C]breath that I am [G]able
I will [C]sing of the [D]goodness of [G]God`,
  },
  'way maker': {
    baseKey: 'E',
    lyrics: `[Verse 1]
You are [A]here, moving in our [E]midst
I worship [B]You, I worship [C#m]You
You are [A]here, working in this [E]place
I worship [B]You, I worship [C#m]You

[Chorus]
[A]Way maker, miracle worker, promise keeper
[E]Light in the darkness, my [B]God, that is who You [C#m]are`,
  },
  '10000 reasons': {
    baseKey: 'G',
    lyrics: `[Chorus]
Bless the [C]Lord, O my [G]soul, [D/F#]O my [Em]soul
[C]Worship His [G]holy [Dsus4]name [D]
Sing like [C]never be[Em]fore, [C]O my [D]soul
I'll [C]worship Your [D]holy [G]name`,
  },
  'build my life': {
    baseKey: 'G',
    lyrics: `[Chorus]
I will [C]build my life upon Your [Em]love
It is a firm foun[D]dation
I will [C]put my trust in You a[Em]lone
And I will not be [D]shaken`,
  },
  'what a beautiful name': {
    baseKey: 'D',
    lyrics: `[Chorus]
What a beautiful Name it [D]is, what a beautiful Name it [A]is
The Name of [Bm]Jesus [A]Christ my [G]King
What a beautiful Name it [D/F#]is, nothing compares to [A]this
What a beautiful Name it [Bm]is, the [A]Name of [G]Jesus`,
  },
  'great are you lord': {
    baseKey: 'G',
    lyrics: `[Chorus]
It's Your [C]breath in our [Em]lungs
So we [D]pour out our praise, we pour out our praise
It's Your [C]breath in our [Em]lungs
So we [D]pour out our praise to You only`,
  },
  'holy forever': {
    baseKey: 'G',
    lyrics: `[Chorus]
Your name is the [C]highest, Your name is the [Em]greatest
Your name [D]stands above them all
All thrones and do[C]minions, all powers and po[Em]sitions
Your name [D]stands above them all`,
  },
  'gratitude': {
    baseKey: 'G',
    lyrics: `[Chorus]
So I throw up my [G]hands and praise You again and a[Em]gain
Cause all that I [D]have is a halle[C]lujah, hallelujah
And I know it's not [G]much, but I've nothing else fit for a [Em]King
Except for a [D]heart singing halle[C]lujah, hallelujah`,
  },
  'set a fire': {
    baseKey: 'C',
    lyrics: `[Chorus]
Set a [C]fire down in my soul
That I can't con[F]tain and I can't control
I want [Am]more of You, God, I want [F]more of You, God`,
  },
};

export function lookupOfflineSongChords(
  title: string,
  targetKey: string
): { found: boolean; lyrics: string } {
  const norm = (title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const matchKey = Object.keys(OFFLINE_CHORD_BANK).find(
    (k) => norm === k || norm.includes(k) || k.includes(norm)
  );

  if (!matchKey) return { found: false, lyrics: '' };
  const entry = OFFLINE_CHORD_BANK[matchKey];
  const desired = (targetKey || entry.baseKey).trim();
  const transposed = transposeChordProLyrics(entry.lyrics, entry.baseKey, desired);
  return { found: true, lyrics: transposed };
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
