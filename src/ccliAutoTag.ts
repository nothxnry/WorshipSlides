import { getSongLicenses } from './historyHelper';

// Built-in dictionary of common worship songs (you can expand this anytime)
const WORSHIP_CCLI_INDEX: Record<string, { ccli: string; copyright: string; artist: string }> = {
  'goodness of god': { ccli: '7117726', copyright: '© 2018 Bethel Music Publishing', artist: 'Bethel Music' },
  'way maker': { ccli: '7115744', copyright: '© 2016 Integrity Music Europe', artist: 'Sinach' },
  'what a beautiful name': { ccli: '7068424', copyright: '© 2016 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  '10000 reasons': { ccli: '6016351', copyright: '© 2011 Thankyou Music', artist: 'Matt Redman' },
  '10,000 reasons': { ccli: '6016351', copyright: '© 2011 Thankyou Music', artist: 'Matt Redman' },
  'bless the lord': { ccli: '6016351', copyright: '© 2011 Thankyou Music', artist: 'Matt Redman' },
  'holy forever': { ccli: '7201044', copyright: '© 2022 Chris Tomlin Music', artist: 'Chris Tomlin' },
  'gratitude': { ccli: '7158417', copyright: '© 2019 Brandon Lake Music', artist: 'Brandon Lake' },
  'praise': { ccli: '7213077', copyright: '© 2023 Elevation Worship Publishing', artist: 'Elevation Worship' },
  'great are you lord': { ccli: '6460220', copyright: '© 2012 Open Hands Music', artist: 'All Sons & Daughters' },
  'how great is our god': { ccli: '4348399', copyright: '© 2004 Sixsteps Music', artist: 'Chris Tomlin' },
  'amazing grace': { ccli: '22025', copyright: 'Public Domain', artist: 'John Newton' },
  'good good father': { ccli: '7036612', copyright: '© 2014 Capitol CMG Paragon', artist: 'Chris Tomlin' },
  'jesus be the name': { ccli: '7197255', copyright: '© 2022 Elevation Worship Publishing', artist: 'Elevation Rhythm' },
  'oceans': { ccli: '6428767', copyright: '© 2012 Hillsong Music Publishing', artist: 'Hillsong United' },
  'living hope': { ccli: '7106807', copyright: '© 2017 Phil Wickham Music', artist: 'Phil Wickham' },
  'build my life': { ccli: '7070345', copyright: '© 2016 Kaple Music', artist: 'Pat Barrett' },
  'king of kings': { ccli: '7127647', copyright: '© 2019 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'house of the lord': { ccli: '7168995', copyright: '© 2020 Phil Wickham Music', artist: 'Phil Wickham' },
  'firm foundation': { ccli: '7188203', copyright: '© 2021 Cody Carnes Music', artist: 'Cody Carnes' },
  '100 billion x': { ccli: '7084123', copyright: '© 2017 Hillsong Music Publishing', artist: 'Hillsong United' },
  'so will i': { ccli: '7084123', copyright: '© 2017 Hillsong Music Publishing', artist: 'Hillsong United' },
  'in christ alone': { ccli: '3350395', copyright: '© 2001 Thankyou Music', artist: 'Stuart Townend & Keith Getty' },
  'cornerstone': { ccli: '6158927', copyright: '© 2011 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'reckless love': { ccli: '7089641', copyright: '© 2017 Bethel Music Publishing', artist: 'Cory Asbury' },
  'raise a hallelujah': { ccli: '7119315', copyright: '© 2018 Bethel Music Publishing', artist: 'Bethel Music' },
  'this i believe': { ccli: '7018338', copyright: '© 2014 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'no longer slaves': { ccli: '7030123', copyright: '© 2014 Bethel Music Publishing', artist: 'Bethel Music' },
  'lion and the lamb': { ccli: '7038281', copyright: '© 2015 Meaux Mercy', artist: 'Leeland / Bethel Music' },
  'king of my heart': { ccli: '7046145', copyright: '© 2015 Meaux Jeaux Music', artist: 'John Mark & Sarah McMillan' },
};

function normalizeTitle(t: string): string {
  return t.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9\s]/g, '').trim();
}

export interface AutoSongResult {
  title: string;
  artist: string;
  lyrics: string;
  ccliNumber: string;
  copyright: string;
}

export async function lookupSongMetadataAndLyrics(title: string, artist = ''): Promise<AutoSongResult> {
  const norm = normalizeTitle(title);

  // 1. Check user's previously saved licenses first
  const savedLicenses = getSongLicenses();
  const savedMatch = Object.entries(savedLicenses).find(
    ([key]) => normalizeTitle(key) === norm
  )?.[1];

  // 2. Check built-in CCLI worship index
  const indexMatch = WORSHIP_CCLI_INDEX[norm];

  // 3. Query LRCLIB for lyrics + MusicBrainz for copyright year/artist in parallel
const query = encodeURIComponent(`${title.trim()} ${artist.trim()}`.trim());
const lrcUrl = ['https://lrclib.net', 'api', 'search'].join('/') + '?q=' + query;
const quotedTitle = encodeURIComponent('"' + title.trim() + '"');
const mbUrl = ['https://musicbrainz.org', 'ws', '2', 'recording'].join('/') + '/?query=recording:' + quotedTitle + '&limit=3&fmt=json';


  const [lrcRes, mbRes] = await Promise.allSettled([
    fetch(lrcUrl).then((r) => r.json()),
    fetch(mbUrl, {
      headers: { 'User-Agent': 'WorshipSlides/1.0 (https://worshipslides.app)' },
    }).then((r) => r.json()),
  ]);

  let plainLyrics = '';
  let detectedArtist = artist.trim() || indexMatch?.artist || '';
  let detectedTitle = title.trim();

  if (lrcRes.status === 'fulfilled' && Array.isArray(lrcRes.value)) {
    const best = lrcRes.value.find((r: any) => r.plainLyrics && r.plainLyrics.trim().length > 20);
    if (best) {
      plainLyrics = best.plainLyrics;
      if (!detectedArtist && best.artistName) detectedArtist = best.artistName;
      if (best.trackName) detectedTitle = best.trackName;
    }
  }

  let autoCopyright = savedMatch?.copyright || indexMatch?.copyright || '';
  if (!autoCopyright && mbRes.status === 'fulfilled' && Array.isArray(mbRes.value?.recordings)) {
    const rec = mbRes.value.recordings[0];
    const year = rec?.['first-release-date']?.slice(0, 4);
    const credit = rec?.['artist-credit']?.[0]?.name || detectedArtist;
    if (year && credit) {
      autoCopyright = `© ${year} ${credit}`;
    }
  }

  return {
    title: detectedTitle,
    artist: detectedArtist,
    lyrics: plainLyrics,
    ccliNumber: savedMatch?.ccliNumber || indexMatch?.ccli || '',
    copyright: autoCopyright,
  };
}
