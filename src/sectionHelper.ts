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

export function splitLyricsWithSections(raw: string, maxLines = 4): ParsedSectionSlide[] {
  if (!raw) return [];

  const lines = raw.split('\r\n').join('\n').split('\n');
  const groups: Array<{ label: string; lines: string[] }> = [];
  let currentLabel = 'Verse 1';
  let currentLines: string[] = [];
  let verseCounter = 1;

  const flushGroup = () => {
    const trimmed = currentLines.map((l) => l.trim()).filter(Boolean);
    if (trimmed.length > 0) {
      groups.push({ label: currentLabel, lines: trimmed });
    }
    currentLines = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const headerMatch = trimmed.match(/^\[([^\]]+)\]$/);
    if (headerMatch) {
      flushGroup();
      currentLabel = headerMatch[1].trim();
      continue;
    }
    if (!trimmed) {
      flushGroup();
      // If no explicit bracket tag was used, auto-increment verse label on blank lines
      if (!raw.includes('[')) {
        verseCounter += 1;
        currentLabel = `Slide ${verseCounter}`;
      }
      continue;
    }
    currentLines.push(trimmed);
  }
  flushGroup();

  // If raw lyrics had no brackets at all, label first group "Slide 1"
  if (!raw.includes('[') && groups.length > 0) {
    groups[0].label = 'Slide 1';
  }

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
