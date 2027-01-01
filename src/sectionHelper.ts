export interface ParsedSectionSlide {
  sectionLabel: string;
  sectionColor: string;
  text: string;
}

export function getSectionBadgeColor(label: string): string {
  const lower = (label || '').toLowerCase();
  if (lower.includes('chorus') && !lower.includes('pre')) return '#10B981'; // Emerald Green
  if (lower.includes('pre-chorus') || lower.includes('pre chorus')) return '#F59E0B'; // Amber
  if (lower.includes('bridge')) return '#8B5CF6'; // Purple
  if (lower.includes('tag') || lower.includes('outro') || lower.includes('ending')) return '#EC4899'; // Pink
  if (lower.includes('intro') || lower.includes('instrumental')) return '#06B6D4'; // Cyan
  return '#3B82F6'; // Royal Blue (Verse)
}

function normalizeStanzaForMatch(lines: string[]): string {
  return lines
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitLyricsWithSections(raw: string, maxLines = 4): ParsedSectionSlide[] {
  if (!raw) return [];

  const lines = raw.split('\r\n').join('\n').split('\n');
  const groups: Array<{ label: string; explicit: boolean; lines: string[] }> = [];
  let currentLabel = '';
  let currentExplicit = false;
  let currentLines: string[] = [];

  const flushGroup = () => {
    const trimmed = currentLines.map((l) => l.trim()).filter(Boolean);
    if (trimmed.length > 0) {
      groups.push({ label: currentLabel, explicit: currentExplicit, lines: trimmed });
    }
    currentLines = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    // Match [Verse 1], [Chorus], or "Chorus:" / "Verse 1:" on its own line
    const bracketMatch = trimmed.match(/^\[([^\]]+)\]$/);
    const colonMatch = trimmed.match(/^(verse\s*\d*|chorus|pre-?chorus|bridge|tag|outro|intro)\s*:?$/i);

    if (bracketMatch || colonMatch) {
      flushGroup();
      currentLabel = (bracketMatch ? bracketMatch[1] : colonMatch![1]).trim();
      currentExplicit = true;
      continue;
    }

    if (!trimmed) {
      flushGroup();
      if (!currentExplicit) {
        currentLabel = '';
      }
      continue;
    }

    currentLines.push(trimmed);
  }
  flushGroup();

  // Smart auto-detection for stanzas without explicit [Section] headers:
  // Any stanza that repeats 2+ times is automatically identified as the Chorus!
  const freqMap = new Map<string, number>();
  groups.forEach((g) => {
    if (!g.explicit) {
      const sig = normalizeStanzaForMatch(g.lines);
      if (sig.length > 8) {
        freqMap.set(sig, (freqMap.get(sig) || 0) + 1);
      }
    }
  });

  let verseNum = 1;
  let chorusSeen = false;
  groups.forEach((g, idx) => {
    if (g.explicit && g.label) return;
    const sig = normalizeStanzaForMatch(g.lines);
    const count = freqMap.get(sig) || 1;

    if (count >= 2) {
      g.label = 'Chorus';
      chorusSeen = true;
    } else if (chorusSeen && idx >= groups.length - 2 && verseNum >= 3 && idx < groups.length - 1) {
      g.label = 'Bridge';
    } else {
      g.label = `Verse ${verseNum}`;
      verseNum += 1;
    }
  });

  const out: ParsedSectionSlide[] = [];
  groups.forEach((g) => {
    const color = getSectionBadgeColor(g.label);
    for (let i = 0; i < g.lines.length; i += maxLines) {
      out.push({
        sectionLabel: g.label,
        sectionColor: color,
        text: g.lines.slice(i, i + maxLines).join('\n'),
      });
    }
  });

  return out;
}
