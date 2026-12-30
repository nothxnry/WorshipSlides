export interface BibleSlideItem {
  type: 'custom';
  heading: string;
  body: string;
  position: 'center';
  bgId: string;
  elements: Array<{
    id: string;
    text: string;
    x: number;
    y: number;
    width: number;
    fontSize: number;
    fontFamily: string;
    color: string;
    bold: boolean;
    align: 'left' | 'center' | 'right';
    bgBox?: string;
  }>;
}

export async function fetchBibleSlides(
  reference: string,
  translation: 'web' | 'kjv' | 'asv' | 'bbe' = 'web',
  versesPerSlide = 2
): Promise<{ referenceLabel: string; slides: BibleSlideItem[] }> {
  const cleanRef = reference.trim();
  if (!cleanRef) throw new Error('Please enter a scripture reference (e.g. John 3:16-17)');

  const url = `https://bible-api.com{encodeURIComponent(cleanRef)}?translation=${translation}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Passage not found—check spelling (e.g. Psalm 23:1-4 or Romans 8:28)');
  }

  const data = await res.json();
  const verses: Array<{ verse: number; text: string }> = Array.isArray(data.verses) ? data.verses : [];
  const transLabel = translation.toUpperCase();
  const bookAndChapter = data.reference
    ? data.reference.split(':')[0]
    : cleanRef.split(':')[0];

  if (verses.length === 0 && data.text) {
    const label = `${data.reference || cleanRef} (${transLabel})`;
    return {
      referenceLabel: label,
      slides: [buildSingleBibleSlide(label, data.text.trim())],
    };
  }

  const slides: BibleSlideItem[] = [];
  for (let i = 0; i < verses.length; i += versesPerSlide) {
    const chunk = verses.slice(i, i + versesPerSlide);
    const firstV = chunk[0].verse;
    const lastV = chunk[chunk.length - 1].verse;
    const verseRange = firstV === lastV ? `${firstV}` : `${firstV}-${lastV}`;
    const slideRef = `${bookAndChapter}:${verseRange} (${transLabel})`;

    const combinedText = chunk
      .map((v) => `${v.verse} ${v.text.replace(/\s+/g, ' ').trim()}`)
      .join('\n\n');

    slides.push(buildSingleBibleSlide(slideRef, combinedText));
  }

  return {
    referenceLabel: `${data.reference || cleanRef} (${transLabel})`,
    slides,
  };
}

function buildSingleBibleSlide(referenceTitle: string, scriptureBody: string): BibleSlideItem {
  return {
    type: 'custom',
    heading: referenceTitle,
    body: scriptureBody,
    position: 'center',
    bgId: '',
    elements: [
      {
        id: `bible-text-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: scriptureBody,
        x: 50,
        y: 46,
        width: 82,
        fontSize: 3.1,
        fontFamily: "'Lora', Georgia, serif",
        color: '#FFFFFF',
        bold: false,
        align: 'center',
      },
      {
        id: `bible-ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: referenceTitle,
        x: 50,
        y: 82,
        width: 70,
        fontSize: 2.1,
        fontFamily: "'Jost', sans-serif",
        color: '#93C5FD',
        bold: true,
        align: 'center',
        bgBox: 'rgba(15, 23, 42, 0.55)',
      },
    ],
  };
}
