const CHORD_TOKEN_REGEX = /\[([A-G][#b]?(?:m|maj|min|sus|dim|aug|add)?[0-9]*(?:\/[A-G][#b]?)?)\]/g;

export function stripChordsFromText(text: string): string {
  if (!text) return '';
  return text
    .replace(CHORD_TOKEN_REGEX, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^ +/gm, '');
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

  // Strip inline chords so imported .cho files load as clean congregation lyrics
  const lyricsOnly = stripChordsFromText(cleanedLyrics);

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    artist: artistMatch ? artistMatch[1].trim() : '',
    key: keyMatch ? keyMatch[1].trim() : '',
    ccliNumber: ccliMatch ? ccliMatch[1].replace(/\D/g, '') : '',
    copyright: copyMatch ? copyMatch[1].trim() : '',
    lyrics: lyricsOnly,
  };
}
