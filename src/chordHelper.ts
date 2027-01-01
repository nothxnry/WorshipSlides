const CHORD_TOKEN_REGEX = /\[([A-G][#b]?(?:m|maj|min|sus|dim|aug|add)?[0-9]*(?:\/[A-G][#b]?)?)\]/g;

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
