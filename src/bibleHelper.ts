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

const BOOK_NUMBERS: Record<string, number> = {
  genesis: 1, gen: 1, exodus: 2, exod: 2, leviticus: 3, lev: 3, numbers: 4, num: 4,
  deuteronomy: 5, deut: 5, joshua: 6, josh: 6, judges: 7, judg: 7, ruth: 8,
  '1 samuel': 9, '1sam': 9, '2 samuel': 10, '2sam': 10, '1 kings': 11, '1kgs': 11,
  '2 kings': 12, '2kgs': 12, '1 chronicles': 13, '2 chronicles': 14, ezra: 15,
  nehemiah: 16, neh: 16, esther: 17, job: 18, psalm: 19, psalms: 19, ps: 19,
  proverbs: 20, prov: 20, ecclesiastes: 21, eccl: 21, 'song of solomon': 22,
  isaiah: 23, isa: 23, jeremiah: 24, jer: 24, lamentations: 25, ezekiel: 26,
  daniel: 27, dan: 27, hosea: 28, joel: 29, amos: 30, obadiah: 31, jonah: 32,
  micah: 33, nahum: 34, habakkuk: 35, zephaniah: 36, haggai: 37, zechariah: 38,
  malachi: 39, matthew: 40, matt: 40, mt: 40, mark: 41, mk: 41, luke: 42, lk: 42,
  john: 43, jn: 43, acts: 44, romans: 45, rom: 45, '1 corinthians': 46, '1cor': 46,
  '2 corinthians': 47, '2cor': 47, galatians: 48, gal: 48, ephesians: 49, eph: 49,
  philippians: 50, phil: 50, colossians: 51, col: 51, '1 thessalonians': 52,
  '2 thessalonians': 53, '1 timothy': 54, '1tim': 54, '2 timothy': 55, '2tim': 55,
  titus: 56, philemon: 57, hebrews: 58, heb: 58, james: 59, jas: 59,
  '1 peter': 60, '1pet': 60, '2 peter': 61, '2pet': 61, '1 john': 62, '1jn': 62,
  '2 john': 63, '3 john': 64, jude: 65, revelation: 66, rev: 66,
};

export async function fetchBibleSlides(
  reference: string,
  translation: 'web' | 'kjv' | 'asv' | 'bbe' = 'web',
  versesPerSlide = 2
): Promise<{ referenceLabel: string; slides: BibleSlideItem[] }> {
  const cleanRef = reference.trim();
  if (!cleanRef) throw new Error('Enter a scripture (e.g. John 3:16)');

  const transLabel = translation.toUpperCase();
  let verses: Array<{ verse: number; text: string }> = [];
  let bookAndChapter = cleanRef.split(':')[0].trim();
  let fullRefLabel = `${cleanRef} (${transLabel})`;

  // 1. Primary API: bible-api.com
  try {
    const primaryUrl = ['https://bible-api.com', encodeURIComponent(cleanRef)].join('/') + '?translation=' + translation;
    const res = await fetch(primaryUrl);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.verses) && data.verses.length > 0) {
        verses = data.verses;
        bookAndChapter = data.reference ? data.reference.split(':')[0] : bookAndChapter;
        fullRefLabel = `${data.reference || cleanRef} (${transLabel})`;
      }
    }
  } catch {
    // Fall through to backup API
  }

  // 2. Backup API: bolls.life (if bible-api.com is blocked or unreachable)
  if (verses.length === 0) {
    const parsed = cleanRef.match(/^([1-3]?\s*[a-zA-Z\s]+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
    if (!parsed) {
      throw new Error('Use format like "John 3:16" or "Psalm 23:1-4"');
    }
    const bookName = parsed[1].toLowerCase().trim();
    const bookId = BOOK_NUMBERS[bookName];
    const chapter = Number(parsed[2]);
    const startV = Number(parsed[3]);
    const endV = parsed[4] ? Number(parsed[4]) : startV;

    if (!bookId) throw new Error(`Unknown book "${parsed[1]}"`);

    const bollsUrl = ['https://bolls.life', 'get-text', transLabel, String(bookId), String(chapter)].join('/') + '/';
    const backupRes = await fetch(bollsUrl);
    if (!backupRes.ok) throw new Error('Could not reach Bible service—check internet.');

    const chapterVerses: Array<{ verse: number; text: string }> = await backupRes.json();
    verses = chapterVerses
      .filter((v) => v.verse >= startV && v.verse <= endV)
      .map((v) => ({
        verse: v.verse,
        text: v.text.replace(/<[^>]+>/g, '').trim(),
      }));

    const capBook = parsed[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    bookAndChapter = `${capBook} ${chapter}`;
    fullRefLabel = `${bookAndChapter}:${startV}${endV > startV ? `-${endV}` : ''} (${transLabel})`;
  }

  if (verses.length === 0) {
    throw new Error('Verse not found—check chapter & verse numbers.');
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
    referenceLabel: fullRefLabel,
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
