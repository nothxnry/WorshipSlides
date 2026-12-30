import { getSongLicenses } from './historyHelper';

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
  'so will i': { ccli: '7084123', copyright: '© 2017 Hillsong Music Publishing', artist: 'Hillsong United' },
  'in christ alone': { ccli: '3350395', copyright: '© 2001 Thankyou Music', artist: 'Stuart Townend & Keith Getty' },
  'cornerstone': { ccli: '6158927', copyright: '© 2011 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'reckless love': { ccli: '7089641', copyright: '© 2017 Bethel Music Publishing', artist: 'Cory Asbury' },
  'raise a hallelujah': { ccli: '7119315', copyright: '© 2018 Bethel Music Publishing', artist: 'Bethel Music' },
  'this i believe': { ccli: '7018338', copyright: '© 2014 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'no longer slaves': { ccli: '7030123', copyright: '© 2014 Bethel Music Publishing', artist: 'Bethel Music' },
  'lion and the lamb': { ccli: '7038281', copyright: '© 2015 Meaux Mercy', artist: 'Leeland / Bethel Music' },
  'king of my heart': { ccli: '7046145', copyright: '© 2015 Meaux Jeaux Music', artist: 'John Mark & Sarah McMillan' },
  'here i am to worship': { ccli: '3266032', copyright: '© 2000 Thankyou Music', artist: 'Tim Hughes' },
  'happy day': { ccli: '4847027', copyright: '© 2006 Thankyou Music', artist: 'Tim Hughes' },
  'my lighthouse': { ccli: '7002032', copyright: '© 2013 Thankyou Music', artist: 'Rend Collective' },
  'build your kingdom here': { ccli: '6186078', copyright: '© 2011 Thankyou Music', artist: 'Rend Collective' },
  'our god': { ccli: '5677416', copyright: '© 2010 Thankyou Music', artist: 'Chris Tomlin' },
  'mighty to save': { ccli: '4591782', copyright: '© 2006 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'hosanna': { ccli: '4785835', copyright: '© 2006 Hillsong Music Publishing', artist: 'Brooke Ligertwood' },
  'forever': { ccli: '3148428', copyright: '© 2001 Sixsteps Music', artist: 'Chris Tomlin' },
  'blessed be your name': { ccli: '3798438', copyright: '© 2002 Thankyou Music', artist: 'Matt Redman' },
  'heart of worship': { ccli: '2296522', copyright: '© 1999 Thankyou Music', artist: 'Matt Redman' },
  'how great thou art': { ccli: '14181', copyright: '© 1949 Stuart Hine Trust', artist: 'Stuart K. Hine' },
  'before the throne of god above': { ccli: '2306412', copyright: '© 1997 Sovereign Grace Worship', artist: 'Vikki Cook' },
  'yet not i but through christ in me': { ccli: '7121852', copyright: '© 2018 CityAlight Music', artist: 'CityAlight' },
  'christ is enough': { ccli: '6514035', copyright: '© 2012 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'o praise the name': { ccli: '7037787', copyright: '© 2015 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'who you say i am': { ccli: '7102401', copyright: '© 2017 Hillsong Music Publishing', artist: 'Hillsong Worship' },
  'tremble': { ccli: '7065049', copyright: '© 2016 Mosaic MSC Music', artist: 'Mosaic MSC' },
  'do it again': { ccli: '7067555', copyright: '© 2016 Elevation Worship Publishing', artist: 'Elevation Worship' },
  'graves into gardens': { ccli: '7138219', copyright: '© 2019 Elevation Worship Publishing', artist: 'Elevation Worship' },
  'jireh': { ccli: '7164818', copyright: '© 2021 Maverick City Publishing', artist: 'Elevation Worship & Maverick City' },
  'same god': { ccli: '7183537', copyright: '© 2022 Elevation Worship Publishing', artist: 'Elevation Worship' },
  'trust in god': { ccli: '7206001', copyright: '© 2023 Elevation Worship Publishing', artist: 'Elevation Worship' },
  'battle belongs': { ccli: '7148126', copyright: '© 2020 Phil Wickham Music', artist: 'Phil Wickham' },
  'this is amazing grace': { ccli: '6333821', copyright: '© 2012 Phil Wickham Music', artist: 'Phil Wickham' },
  'egypt': { ccli: '7157594', copyright: '© 2020 Bethel Music Publishing', artist: 'Bethel Music' },
  'another in the fire': { ccli: '7124907', copyright: '© 2018 Hillsong Music Publishing', artist: 'Hillsong United' },
  'it is well': { ccli: '7021972', copyright: '© 2013 Bethel Music Publishing', artist: 'Kristene DiMarco' },
  'worth of it all': { ccli: '6280644', copyright: '© 2012 Forerunner Worship', artist: 'David Brymer' },
  'worthy of it all': { ccli: '6280644', copyright: '© 2012 Forerunner Worship', artist: 'David Brymer' },
  'ever be': { ccli: '7030065', copyright: '© 2014 Bethel Music Publishing', artist: 'Kalley Heiligenthal' },
  'lord i need you': { ccli: '5925687', copyright: '© 2011 Sixsteps Music', artist: 'Matt Maher' },
};

function normalizeTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\b(live|acoustic|studio|radio|edit|version)\b/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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

  // 3. Query LRCLIB (lyrics), MusicBrainz (year/credit), and iTunes Search (label/year) in parallel
  const query = encodeURIComponent(`${title.trim()} ${artist.trim()}`.trim());
  const lrcUrl = ['https://lrclib.net', 'api', 'search'].join('/') + '?q=' + query;
  const quotedTitle = encodeURIComponent('"' + title.trim() + '"');
  const mbUrl = ['https://musicbrainz.org', 'ws', '2', 'recording'].join('/') + '/?query=recording:' + quotedTitle + '&limit=3&fmt=json';
  const itunesUrl = ['https://apple.com', 'search'].join('/') + '?term=' + query + '&entity=song&limit=1';

  const [lrcRes, mbRes, itunesRes] = await Promise.allSettled([
    fetch(lrcUrl).then((r) => r.json()),
    fetch(mbUrl, {
      headers: { 'User-Agent': 'WorshipSlides/1.0 (https://worshipslides.app)' },
    }).then((r) => r.json()),
    fetch(itunesUrl).then((r) => r.json()),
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

  // Re-check dictionary using the cleaned trackName returned by LRCLIB
  const secondIndexMatch = indexMatch || WORSHIP_CCLI_INDEX[normalizeTitle(detectedTitle)];

  let autoCopyright = savedMatch?.copyright || secondIndexMatch?.copyright || '';

  // Try MusicBrainz first
  if (!autoCopyright && mbRes.status === 'fulfilled' && Array.isArray(mbRes.value?.recordings)) {
    const rec = mbRes.value.recordings[0];
    const year = rec?.['first-release-date']?.slice(0, 4);
    const credit = rec?.['artist-credit']?.[0]?.name || detectedArtist;
    if (year && credit) {
      autoCopyright = `© ${year} ${credit}`;
    }
  }

  // Fallback to iTunes Search API if MusicBrainz had no release date
  if (!autoCopyright && itunesRes.status === 'fulfilled' && Array.isArray(itunesRes.value?.results)) {
    const track = itunesRes.value.results[0];
    const year = track?.releaseDate?.slice(0, 4);
    const publisher = track?.artistName || detectedArtist;
    if (year && publisher) {
      autoCopyright = `© ${year} ${publisher}`;
    }
  }

  return {
    title: detectedTitle,
    artist: detectedArtist,
    lyrics: plainLyrics,
    ccliNumber: savedMatch?.ccliNumber || secondIndexMatch?.ccli || '',
    copyright: autoCopyright,
  };
}
