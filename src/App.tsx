import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { Plus, ListMusic, Music, Settings, Download, LogOut, Sparkles, Monitor } from 'lucide-react';
import { Presenter } from './Presenter';
import { SetlistsView, SongsView } from './Views';
import { SettingsModal, SongModal, SetlistModal, formatLyricsForSlides } from './AppModals';
import { logSongProjection, getSongLicenses, setSongLicense } from './historyHelper';
import { splitLyricsWithSections } from './sectionHelper';
import { exportWorshipBundle, parseWorshipBundleFile } from './bundleHelper';
import {
  BACKGROUND_PRESETS,
  FONT_OPTIONS,
  CURRENT_APP_VERSION,
  getInitialTheme,
  getInitialPref,
  parseVersion,
} from './appConfig';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'setlists' | 'songs'>('setlists');
  const [songs, setSongs] = useState<any[]>([]);
  const [setlists, setSetlists] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [maxLinesPerSlide, setMaxLinesPerSlide] = useState<number>(() => getInitialPref('ws_max_lines', 4));
  const [showTitleSlides, setShowTitleSlides] = useState<boolean>(() => getInitialPref('ws_show_titles', true));
  const [fadeEnabled, setFadeEnabled] = useState<boolean>(() => getInitialPref('ws_fade', true));
  const [recordHistory, setRecordHistory] = useState<boolean>(() => getInitialPref('ws_record_history', true));
  const [showCcliFooter, setShowCcliFooter] = useState<boolean>(() => getInitialPref('ws_ccli_footer', false));
  const [churchCcliLicense, setChurchCcliLicense] = useState<string>(() => getInitialPref('ws_church_ccli', ''));
  const [songBgMap, setSongBgMap] = useState<Record<string, string>>(() => getInitialPref('ws_song_bg_map', {}));

  const [selectedBg, setSelectedBg] = useState(BACKGROUND_PRESETS[0]);
  const [customMediaUrl, setCustomMediaUrl] = useState('');
  const [uploadedMediaKind, setUploadedMediaKind] = useState<'' | 'image' | 'video'>('');
  const [customMediaFailed, setCustomMediaFailed] = useState(false);
  const [overlayDarkness] = useState(35);
  const [slideFont, setSlideFont] = useState(FONT_OPTIONS[0]);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
  const [showBgModal, setShowBgModal] = useState(false);

  const [openMenuSetlistId, setOpenMenuSetlistId] = useState<any>(null);
  const [openMenuSongId, setOpenMenuSongId] = useState<any>(null);

  const [isAddSongOpen, setIsAddSongOpen] = useState(false);
  const [newSong, setNewSong] = useState({ title: '', artist: '', key: '', ccliNumber: '', copyright: '', lyrics: '' });
  const [editingSong, setEditingSong] = useState<any>(null);

  const [isAddSetlistOpen, setIsAddSetlistOpen] = useState(false);
  const [newSetlistTitle, setNewSetlistTitle] = useState('');
  const [selectedSetlistItems, setSelectedSetlistItems] = useState<any[]>([]);

  const [editingSetlist, setEditingSetlist] = useState<any>(null);
  const [editSetlistTitle, setEditSetlistTitle] = useState('');
  const [editSetlistItems, setEditSetlistItems] = useState<any[]>([]);

  const [presentingSlides, setPresentingSlides] = useState<any[] | null>(null);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);

  const [latestRelease, setLatestRelease] = useState<{ version: string; url: string } | null>(null);
  const isElectronApp = typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes('electron');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ws_theme', theme);
  }, [theme]);

  useEffect(() => { localStorage.setItem('ws_max_lines', JSON.stringify(maxLinesPerSlide)); }, [maxLinesPerSlide]);
  useEffect(() => { localStorage.setItem('ws_show_titles', JSON.stringify(showTitleSlides)); }, [showTitleSlides]);
  useEffect(() => { localStorage.setItem('ws_fade', JSON.stringify(fadeEnabled)); }, [fadeEnabled]);
  useEffect(() => { localStorage.setItem('ws_record_history', JSON.stringify(recordHistory)); }, [recordHistory]);
  useEffect(() => { localStorage.setItem('ws_ccli_footer', JSON.stringify(showCcliFooter)); }, [showCcliFooter]);
  useEffect(() => { localStorage.setItem('ws_church_ccli', JSON.stringify(churchCcliLicense)); }, [churchCcliLicense]);
  useEffect(() => { localStorage.setItem('ws_song_bg_map', JSON.stringify(songBgMap)); }, [songBgMap]);

  useEffect(() => {
    const closeMenus = () => {
      setOpenMenuSetlistId(null);
      setOpenMenuSongId(null);
    };
    window.addEventListener('click', closeMenus);
    return () => window.removeEventListener('click', closeMenus);
  }, []);

  useEffect(() => {
    const savedBgId = localStorage.getItem('ws_bg_id');
    const savedCustomUrl = localStorage.getItem('ws_custom_url');
    const savedFontId = localStorage.getItem('ws_font_id');
    const savedFontSize = localStorage.getItem('ws_font_size');

    if (savedBgId) {
      const foundBg = BACKGROUND_PRESETS.find((b) => b.id === savedBgId);
      if (foundBg) setSelectedBg(foundBg);
    }
    if (savedCustomUrl && !savedCustomUrl.startsWith('blob:')) setCustomMediaUrl(savedCustomUrl);
    if (savedFontId) {
      const foundFont = FONT_OPTIONS.find((f) => f.id === savedFontId);
      if (foundFont) setSlideFont(foundFont);
    }
    if (savedFontSize === 'large') setFontSize('large');
  }, []);

  useEffect(() => {
    localStorage.setItem('ws_bg_id', selectedBg.id);
    if (!customMediaUrl.startsWith('blob:')) {
      try {
        localStorage.setItem('ws_custom_url', customMediaUrl);
      } catch {
        // Ignore quota if large data URL
      }
    }
    localStorage.setItem('ws_font_id', slideFont.id);
    localStorage.setItem('ws_font_size', fontSize);
  }, [selectedBg, customMediaUrl, slideFont, fontSize]);

  useEffect(() => {
    fetch('https://github.com/nothxnry/WorshipSlides-Public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.tag_name) return;
        const remoteVer = data.tag_name.replace(/^v/i, '');
        if (parseVersion(remoteVer) > parseVersion(CURRENT_APP_VERSION)) {
          setLatestRelease({
            version: remoteVer,
            url: data.html_url || 'https://github.com/nothxnry/WorshipSlides-Public',
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      try {
        const cachedSongs = JSON.parse(localStorage.getItem('ws_cache_songs') || 'null');
        const cachedSetlists = JSON.parse(localStorage.getItem('ws_cache_setlists') || 'null');
        if (Array.isArray(cachedSongs) && cachedSongs.length > 0) setSongs(cachedSongs);
        if (Array.isArray(cachedSetlists) && cachedSetlists.length > 0) setSetlists(cachedSetlists);
      } catch {
        // Ignore cache error
      }
      fetchData();
    }
  }, [session]);

  async function fetchData() {
    setLoading(true);
    const { data: songsData } = await supabase.from('songs').select('*').order('created_at', { ascending: false });
    const { data: setlistsData } = await supabase.from('setlist').select('*').order('created_at', { ascending: false });
    if (songsData) {
      setSongs(songsData);
      try { localStorage.setItem('ws_cache_songs', JSON.stringify(songsData)); } catch {}
    }
    if (setlistsData) {
      setSetlists(setlistsData);
      try { localStorage.setItem('ws_cache_setlists', JSON.stringify(setlistsData)); } catch {}
    }
    setLoading(false);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setAuthSubmitting(true);

    if (authMode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthError(error.message);
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setAuthError(error.message);
      else setAuthMessage('Account created! You can now sign in (or check your email if confirmation is enabled).');
    }
    setAuthSubmitting(false);
  }

  async function handleAddSong(e: React.FormEvent) {
    e.preventDefault();
    if (!newSong.title.trim()) return;
    const formattedLyrics = formatLyricsForSlides(newSong.lyrics, maxLinesPerSlide);
    const { data, error } = await supabase
      .from('songs')
      .insert([{
        title: newSong.title,
        artist: newSong.artist,
        key: newSong.key,
        lyrics: formattedLyrics,
        user_id: session.user.id,
      }])
      .select();

    if (!error) {
      const createdSongId = data?.[0]?.id;
      if (newSong.ccliNumber.trim() || newSong.copyright.trim()) {
        const licensePayload = {
          ccliNumber: newSong.ccliNumber.trim(),
          copyright: newSong.copyright.trim(),
        };
        if (createdSongId) setSongLicense(createdSongId, licensePayload);
        setSongLicense(newSong.title.trim(), licensePayload);
      }
      setNewSong({ title: '', artist: '', key: '', ccliNumber: '', copyright: '', lyrics: '' });
      setIsAddSongOpen(false);
      fetchData();
    } else {
      alert('Error adding song: ' + error.message);
    }
  }

  async function handleUpdateSong(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSong) return;
    const formattedLyrics = formatLyricsForSlides(editingSong.lyrics, maxLinesPerSlide);
    const { error } = await supabase
      .from('songs')
      .update({
        title: editingSong.title,
        artist: editingSong.artist,
        key: editingSong.key,
        lyrics: formattedLyrics,
      })
      .eq('id', editingSong.id);

    if (!error) {
      setSongLicense(editingSong.id, {
        ccliNumber: (editingSong.ccliNumber || '').trim(),
        copyright: (editingSong.copyright || '').trim(),
      });
      setEditingSong(null);
      fetchData();
    } else {
      alert('Error updating song: ' + error.message);
    }
  }

  async function handleDeleteSong(id: any) {
    const { error } = await supabase.from('songs').delete().eq('id', id);
    if (!error) fetchData();
    else alert('Error deleting song: ' + error.message);
  }

  async function handleAddSetlist(e: React.FormEvent) {
    e.preventDefault();
    if (!newSetlistTitle.trim()) return;
    const cleanedItems = selectedSetlistItems.map((entry: any) => {
      if (entry && typeof entry === 'object' && entry.type === 'song') {
        const copy = { ...entry };
        delete copy.audioUrl;
        return copy;
      }
      return entry;
    });
    const { error } = await supabase
      .from('setlist')
      .insert([{ title: newSetlistTitle, song_ids: cleanedItems, user_id: session.user.id }]);
    if (!error) {
      setNewSetlistTitle('');
      setSelectedSetlistItems([]);
      setIsAddSetlistOpen(false);
      fetchData();
    } else {
      alert('Error creating setlist: ' + error.message);
    }
  }

  async function handleUpdateSetlist(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSetlist) return;
    const cleanedItems = editSetlistItems.map((entry: any) => {
      if (entry && typeof entry === 'object' && entry.type === 'song') {
        const copy = { ...entry };
        delete copy.audioUrl;
        return copy;
      }
      return entry;
    });
    const { error } = await supabase
      .from('setlist')
      .update({ title: editSetlistTitle, song_ids: cleanedItems })
      .eq('id', editingSetlist.id);
    if (!error) {
      setEditingSetlist(null);
      fetchData();
    } else {
      alert('Error updating setlist: ' + error.message);
    }
  }

  async function handleDeleteSetlist(id: any) {
    const { error } = await supabase.from('setlist').delete().eq('id', id);
    if (!error) fetchData();
    else alert('Error deleting setlist: ' + error.message);
  }
  function handleExportWorshipBundle(setlistItem: any) {
    exportWorshipBundle(setlistItem, songs);
  }

  async function handleImportWorshipBundle(file: File) {
    try {
      const bundle = await parseWorshipBundleFile(file);
      const idMap: Record<string, string> = {};
      const updatedSongsList = [...songs];

      for (const emb of bundle.embeddedSongs || []) {
        const existingMatch = updatedSongsList.find(
          (s) =>
            s.id === emb.id ||
            ((s.title || '').trim().toLowerCase() === (emb.title || '').trim().toLowerCase() &&
              (s.artist || '').trim().toLowerCase() === (emb.artist || '').trim().toLowerCase())
        );

        if (existingMatch) {
          idMap[emb.id] = existingMatch.id;
        } else {
          const localFallbackId = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const newSongRecord = {
            id: localFallbackId,
            title: emb.title,
            artist: emb.artist || '',
            key: emb.key || '',
            lyrics: emb.lyrics || '',
            ccli_number: emb.ccli_number || '',
            copyright: emb.copyright || '',
            default_bg_id: emb.default_bg_id || '',
          };

          try {
            const { data } = await supabase
              .from('songs')
              .insert([{
                title: emb.title,
                artist: emb.artist || '',
                key: emb.key || '',
                lyrics: emb.lyrics || '',
                ccli_number: emb.ccli_number || '',
                copyright: emb.copyright || '',
                default_bg_id: emb.default_bg_id || '',
                user_id: session?.user?.id,
              }])
              .select();
            if (data?.[0]?.id) {
              newSongRecord.id = data[0].id;
            }
          } catch {
            // Offline fallback
          }

          idMap[emb.id] = newSongRecord.id;
          updatedSongsList.unshift(newSongRecord);
          if (emb.ccli_number || emb.copyright) {
            setSongLicense(newSongRecord.id, {
              ccliNumber: emb.ccli_number || '',
              copyright: emb.copyright || '',
            });
          }
        }
      }

      setSongs(updatedSongsList);
      try { localStorage.setItem('ws_cache_songs', JSON.stringify(updatedSongsList)); } catch {}

      const remappedItems = bundle.items.map((entry: any) => {
        if (typeof entry === 'string') {
          return { type: 'song', id: idMap[entry] || entry, bgId: '' };
        }
        if (entry && typeof entry === 'object' && entry.type === 'song') {
          return { ...entry, id: idMap[entry.id] || entry.id };
        }
        return entry;
      });

      const offlineSetlist = {
        id: `offline-setlist-${Date.now()}`,
        title: bundle.setlistTitle,
        song_ids: remappedItems,
      };

      try {
        const { data, error } = await supabase
          .from('setlist')
          .insert([{
            title: bundle.setlistTitle,
            song_ids: remappedItems,
            user_id: session?.user?.id,
          }])
          .select();
        if (!error && data?.[0]) {
          fetchData();
          return;
        }
      } catch {
        // Offline fallback
      }

      const nextSetlists = [offlineSetlist, ...setlists];
      setSetlists(nextSetlists);
      try { localStorage.setItem('ws_cache_setlists', JSON.stringify(nextSetlists)); } catch {}
    } catch (err: any) {
      alert(err?.message || 'Could not import that .worship bundle file.');
    }
  }

  function buildSlidesForSong(song: any, bgId = '') {
    const resolvedBg = bgId || songBgMap[song.id] || song.default_bg_id || '';
    const licenses = getSongLicenses();
    const meta = licenses[song.id] || licenses[song.title] || {};
    const ccliNumber = song.ccli_number || meta.ccliNumber || '';
    const copyright = song.copyright || meta.copyright || '';

    const sectionSlides = splitLyricsWithSections(song.lyrics || '', maxLinesPerSlide);
    const slidesList: any[] = [];

    if (showTitleSlides) {
      slidesList.push({
        type: 'title',
        title: song.title,
        subtitle: song.artist || '',
        sectionLabel: 'Title',
        sectionColor: '#3B82F6',
        isTitleSlide: true,
        bgId: resolvedBg,
        ccliNumber,
        copyright,
      });
    }

    sectionSlides.forEach((sec) => {
      slidesList.push({
        type: 'lyric',
        title: song.title,
        text: sec.text,
        sectionLabel: sec.sectionLabel,
        sectionColor: sec.sectionColor,
        isTitleSlide: false,
        bgId: resolvedBg,
        ccliNumber,
        copyright,
      });
    });

    if (slidesList.length === 0) {
      slidesList.push({
        type: 'title',
        title: song.title,
        subtitle: song.artist || '',
        sectionLabel: 'Title',
        sectionColor: '#3B82F6',
        isTitleSlide: true,
        bgId: resolvedBg,
        ccliNumber,
        copyright,
      });
    }

    return slidesList;
  }

  function buildSlidesForSetlist(item: any) {
    const entries = item.song_ids || [];
    const slidesList: any[] = [];

    entries.forEach((entry: any) => {
      if (entry && typeof entry === 'object' && entry.type === 'custom') {
        slidesList.push({
          type: 'custom',
          heading: entry.heading || '',
          text: entry.body || '',
          elements: Array.isArray(entry.elements) ? entry.elements : undefined,
          isCustomSlide: true,
          isCountdown: Boolean(entry.isCountdown),
          durationSeconds: entry.durationSeconds || 300,
          position: entry.position || 'center',
          bgId: entry.bgId || '',
          customBgUrl: entry.customBgUrl || '',
          originalBgUrl: entry.originalBgUrl || '',
          originalBgColor: entry.originalBgColor || '',
        });
        return;
      }

      const songId = entry && typeof entry === 'object' ? entry.id : entry;
      const songBgId = entry && typeof entry === 'object' ? entry.bgId || '' : '';
      const songCustomBg = entry && typeof entry === 'object' ? entry.customBgUrl || '' : '';
      const songAudioUrl = entry && typeof entry === 'object' ? entry.audioUrl || '' : '';
      const songAudioName = entry && typeof entry === 'object' ? entry.audioName || '' : '';
      const song = songs.find((s) => s.id === songId);
      if (song) {
        const songSlides = buildSlidesForSong(song, songBgId).map((sl, sIdx) =>
          sIdx === 0 && songAudioUrl
            ? { ...sl, customBgUrl: songCustomBg, audioUrl: songAudioUrl, audioName: songAudioName }
            : { ...sl, customBgUrl: songCustomBg }
        );
        slidesList.push(...songSlides);
      }
    });

    return slidesList;
  }

  function presentSetlist(item: any) {
    const slidesList = buildSlidesForSetlist(item);
    if (slidesList.length === 0) {
      alert('This setlist is empty. Edit it to add songs or custom slides.');
      return;
    }

    if (recordHistory) {
      const entries = item.song_ids || [];
      const seenSongIds = new Set<string>();
      entries.forEach((entry: any) => {
        if (entry && typeof entry === 'object' && entry.type === 'custom') return;
        const songId = entry && typeof entry === 'object' ? entry.id : entry;
        if (!songId || seenSongIds.has(String(songId))) return;
        seenSongIds.add(String(songId));
        const song = songs.find((s) => s.id === songId);
        if (song) logSongProjection(song, item.title || 'Setlist');
      });
    }

    setPresentingSlides(slidesList);
    setCurrentSlideIdx(0);
  }

  function presentSingleSong(song: any) {
    if (recordHistory) {
      logSongProjection(song, 'Single Song');
    }
    setPresentingSlides(buildSlidesForSong(song));
    setCurrentSlideIdx(0);
  }

  function handleChangeSongBg(songId: string, bgId: string) {
    setSongBgMap((prev) => ({ ...prev, [songId]: bgId }));
  }

  async function handleChangeSetlistItemBg(setlistItem: any, itemIdx: number, bgId: string) {
    const updatedItems = (setlistItem.song_ids || []).map((entry: any, i: number) => {
      if (i !== itemIdx) return entry;
      if (entry && typeof entry === 'object') return { ...entry, bgId, customBgUrl: '' };
      return { type: 'song', id: entry, bgId, customBgUrl: '' };
    });

    setSetlists((prev) => prev.map((s) => (s.id === setlistItem.id ? { ...s, song_ids: updatedItems } : s)));
    await supabase.from('setlist').update({ song_ids: updatedItems }).eq('id', setlistItem.id);
  }

  async function handleImportPptxToSetlist(file: File) {
    try {
      const { importPptxSlides } = await import('./pptxHelper');
      const { title, slides } = await importPptxSlides(file);
      if (slides.length === 0) {
        alert('No readable slides found inside that PowerPoint file.');
        return;
      }
      const { error } = await supabase
        .from('setlist')
        .insert([{ title, song_ids: slides, user_id: session.user.id }]);
      if (!error) {
        fetchData();
      } else {
        alert('Error saving imported PowerPoint setlist: ' + error.message);
      }
    } catch (err: any) {
      alert('Could not read PowerPoint file: ' + (err?.message || 'Invalid .pptx'));
    }
  }

  async function handleImportPptxAsSong(file: File) {
    try {
      const { importPptxSlides } = await import('./pptxHelper');
      const { title, slides } = await importPptxSlides(file);
      const lyrics = slides
        .map((s: any) => [s.heading, s.body].filter(Boolean).join('\n'))
        .filter(Boolean)
        .join('\n\n');

      if (!lyrics.trim()) {
        alert('No text found inside that PowerPoint file.');
        return;
      }

      const { error } = await supabase
        .from('songs')
        .insert([{ title, artist: '', key: '', lyrics, user_id: session.user.id }]);
      if (!error) {
        fetchData();
      } else {
        alert('Error saving imported song: ' + error.message);
      }
    } catch (err: any) {
      alert('Could not read PowerPoint file: ' + (err?.message || 'Invalid .pptx'));
    }
  }

  async function handleExportSetlistPptx(setlistItem: any) {
    try {
      const { exportSlidesToPptx } = await import('./pptxHelper');
      const slidesList = buildSlidesForSetlist(setlistItem);
      if (slidesList.length === 0) {
        alert('This setlist is empty.');
        return;
      }
      await exportSlidesToPptx(setlistItem.title || 'WorshipSlides-Setlist', slidesList);
    } catch (err: any) {
      alert('Could not export PowerPoint: ' + (err?.message || 'Export failed'));
    }
  }

  async function handleExportSongPptx(song: any) {
    try {
      const { exportSlidesToPptx } = await import('./pptxHelper');
      const slidesList = buildSlidesForSong(song);
      await exportSlidesToPptx(song.title || 'WorshipSlides-Song', slidesList);
    } catch (err: any) {
      alert('Could not export PowerPoint: ' + (err?.message || 'Export failed'));
    }
  }

  function openEditSongModal(song: any) {
    const licenses = getSongLicenses();
    const meta = licenses[song.id] || licenses[song.title] || {};
    setEditingSong({
      ...song,
      ccliNumber: song.ccli_number || meta.ccliNumber || '',
      copyright: song.copyright || meta.copyright || '',
    });
  }

  function openEditSetlistModal(item: any) {
    setEditingSetlist(item);
    setEditSetlistTitle(item.title);
    setEditSetlistItems([...(item.song_ids || [])]);
  }

  const filteredSongs = songs.filter(
    (s) =>
      (s.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.artist || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const hasValidCustomMedia = customMediaUrl.trim().length > 0 && !customMediaFailed;
  const hasMediaBackground = hasValidCustomMedia || selectedBg.type === 'video';

  if (authLoading) {
    return (
      <div className="ambient-mesh" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>Loading WorshipSlides...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="ambient-mesh" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem' }}>
        <div className="liquid-modal" style={{ borderRadius: '1.5rem', maxWidth: '410px', width: '100%', padding: '2.25rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--accent)', color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.85rem' }}>
              <Sparkles size={22} />
            </div>
            <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>WorshipSlides</h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
              {authMode === 'signin' ? 'Sign in to access your church library' : 'Create your WorshipSlides account'}
            </p>
          </div>

          <div className="liquid-pill" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', padding: '0.25rem', borderRadius: '0.85rem', marginBottom: '1.25rem' }}>
            <button
              type="button"
              onClick={() => { setAuthMode('signin'); setAuthError(''); setAuthMessage(''); }}
              style={{
                padding: '0.5rem', borderRadius: '0.65rem', fontSize: '0.825rem', fontWeight: 600,
                background: authMode === 'signin' ? 'var(--surface-solid)' : 'transparent',
                color: authMode === 'signin' ? 'var(--ink)' : 'var(--muted)',
                boxShadow: authMode === 'signin' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setAuthError(''); setAuthMessage(''); }}
              style={{
                padding: '0.5rem', borderRadius: '0.65rem', fontSize: '0.825rem', fontWeight: 600,
                background: authMode === 'signup' ? 'var(--surface-solid)' : 'transparent',
                color: authMode === 'signup' ? 'var(--ink)' : 'var(--muted)',
                boxShadow: authMode === 'signup' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" required minLength={6} placeholder="Password (min. 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} />

            {authError && <p style={{ fontSize: '0.8rem', color: '#DC2626', background: 'rgba(220,38,38,0.08)', padding: '0.6rem 0.75rem', borderRadius: '0.6rem' }}>{authError}</p>}
            {authMessage && <p style={{ fontSize: '0.8rem', color: '#16A34A', background: 'rgba(22,163,74,0.08)', padding: '0.6rem 0.75rem', borderRadius: '0.6rem' }}>{authMessage}</p>}

            <button
              type="submit"
              disabled={authSubmitting}
              style={{ marginTop: '0.25rem', width: '100%', padding: '0.75rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.9rem' }}
            >
              {authSubmitting ? 'Please wait...' : authMode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {!isElectronApp && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-outer)', textAlign: 'center' }}>
              <a
                href="https://github.com/nothxnry/WorshipSlides-Public"
                target="_blank"
                rel="noreferrer"
                className="liquid-pill"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 0.9rem', borderRadius: '0.75rem', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', textDecoration: 'none' }}
              >
                <Monitor size={14} /> Download Desktop App (Windows / Mac / Linux)
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="ambient-mesh" style={{ minHeight: '100vh', color: 'var(--ink)' }}>
      <header className="liquid-nav" style={{ position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0.85rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'var(--accent)', color: 'var(--accent-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={16} />
            </div>
            <span className="font-display" style={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.02em' }}>WorshipSlides</span>
          </div>

          <div className="liquid-pill" style={{ display: 'flex', padding: '0.25rem', borderRadius: '0.85rem', gap: '0.2rem' }}>
            <button
              onClick={() => setActiveTab('setlists')}
              style={{
                padding: '0.45rem 0.9rem', borderRadius: '0.65rem', fontSize: '0.825rem', fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                background: activeTab === 'setlists' ? 'var(--surface-solid)' : 'transparent',
                color: activeTab === 'setlists' ? 'var(--ink)' : 'var(--muted)',
                boxShadow: activeTab === 'setlists' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <ListMusic size={15} /> Setlists
            </button>
            <button
              onClick={() => setActiveTab('songs')}
              style={{
                padding: '0.45rem 0.9rem', borderRadius: '0.65rem', fontSize: '0.825rem', fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                background: activeTab === 'songs' ? 'var(--surface-solid)' : 'transparent',
                color: activeTab === 'songs' ? 'var(--ink)' : 'var(--muted)',
                boxShadow: activeTab === 'songs' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <Music size={15} /> Songs
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {latestRelease && (
              <a
                href={latestRelease.url}
                target="_blank"
                rel="noreferrer"
                style={{ padding: '0.45rem 0.75rem', borderRadius: '0.75rem', fontSize: '0.78rem', fontWeight: 700, background: '#16A34A', color: '#FFFFFF', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Download size={13} /> Update v{latestRelease.version}
              </a>
            )}

            {!isElectronApp && !latestRelease && (
              <a
                href="https://github.com/nothxnry/WorshipSlides-Public"
                target="_blank"
                rel="noreferrer"
                title="Download Desktop App"
                className="liquid-pill"
                style={{ padding: '0.45rem 0.75rem', borderRadius: '0.75rem', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Monitor size={14} /> Desktop App
              </a>
            )}

            <button
              onClick={() => setShowBgModal(true)}
              className="liquid-pill"
              style={{ padding: '0.5rem 0.85rem', borderRadius: '0.75rem', fontSize: '0.825rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--ink)' }}
            >
              <Settings size={14} /> Settings
            </button>

            <button
              onClick={() => supabase.auth.signOut()}
              title="Sign Out"
              className="liquid-pill"
              style={{ padding: '0.5rem', borderRadius: '0.75rem', color: 'var(--muted)', display: 'flex', alignItems: 'center' }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '2rem 1.25rem' }}>
        {loading ? (
          <p style={{ textAlign: 'center', color: 'var(--muted)', padding: '3rem 0' }}>Loading library...</p>
        ) : activeTab === 'setlists' ? (
          <SetlistsView
            setlists={setlists}
            songs={songs}
            selectedBg={selectedBg}
            hasValidCustomMedia={hasValidCustomMedia}
            maxLinesPerSlide={maxLinesPerSlide}
            onNewSetlist={() => setIsAddSetlistOpen(true)}
            onPresentSetlist={presentSetlist}
            openMenuSetlistId={openMenuSetlistId}
            setOpenMenuSetlistId={setOpenMenuSetlistId}
            setOpenMenuSongId={setOpenMenuSongId}
            onEditSetlist={openEditSetlistModal}
            onDeleteSetlist={handleDeleteSetlist}
            presets={BACKGROUND_PRESETS}
            onChangeSetlistItemBg={handleChangeSetlistItemBg}
            onImportPptxToSetlist={handleImportPptxToSetlist}
            onExportSetlistPptx={handleExportSetlistPptx}
            onExportWorshipBundle={handleExportWorshipBundle}
            onImportWorshipBundle={handleImportWorshipBundle}
          />
        ) : (
          <SongsView
            filteredSongs={filteredSongs}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            maxLinesPerSlide={maxLinesPerSlide}
            onNewSong={() => setIsAddSongOpen(true)}
            onPresentSong={presentSingleSong}
            openMenuSongId={openMenuSongId}
            setOpenMenuSongId={setOpenMenuSongId}
            setOpenMenuSetlistId={setOpenMenuSetlistId}
            onEditSong={openEditSongModal}
            onDeleteSong={handleDeleteSong}
            presets={BACKGROUND_PRESETS}
            songBgMap={songBgMap}
            onChangeSongBg={handleChangeSongBg}
            selectedBg={selectedBg}
            onImportPptxAsSong={handleImportPptxAsSong}
            onExportSongPptx={handleExportSongPptx}
          />
        )}
      </main>

      <SettingsModal
        show={showBgModal}
        onClose={() => setShowBgModal(false)}
        selectedBg={selectedBg}
        setSelectedBg={setSelectedBg}
        presets={BACKGROUND_PRESETS}
        customMediaUrl={customMediaUrl}
        setCustomMediaUrl={setCustomMediaUrl}
        uploadedMediaKind={uploadedMediaKind}
        setUploadedMediaKind={setUploadedMediaKind}
        customMediaFailed={customMediaFailed}
        setCustomMediaFailed={setCustomMediaFailed}
        overlayDarkness={overlayDarkness}
        slideFont={slideFont}
        setSlideFont={setSlideFont}
        fonts={FONT_OPTIONS}
        fontSize={fontSize}
        setFontSize={setFontSize}
        hasMediaBackground={hasMediaBackground}
        hasValidCustomMedia={hasValidCustomMedia}
        theme={theme}
        setTheme={setTheme}
        maxLinesPerSlide={maxLinesPerSlide}
        setMaxLinesPerSlide={setMaxLinesPerSlide}
        showTitleSlides={showTitleSlides}
        setShowTitleSlides={setShowTitleSlides}
        fadeEnabled={fadeEnabled}
        setFadeEnabled={setFadeEnabled}
        recordHistory={recordHistory}
        setRecordHistory={setRecordHistory}
        showCcliFooter={showCcliFooter}
        setShowCcliFooter={setShowCcliFooter}
        churchCcliLicense={churchCcliLicense}
        setChurchCcliLicense={setChurchCcliLicense}
        songs={songs}
      />

      <SongModal
        title="Add New Song"
        song={isAddSongOpen ? newSong : null}
        setSong={setNewSong}
        onSubmit={handleAddSong}
        onClose={() => setIsAddSongOpen(false)}
        submitLabel="Save Song"
        maxLinesPerSlide={maxLinesPerSlide}
      />

      <SongModal
        title="Edit Song"
        song={editingSong}
        setSong={setEditingSong}
        onSubmit={handleUpdateSong}
        onClose={() => setEditingSong(null)}
        submitLabel="Update Song"
        maxLinesPerSlide={maxLinesPerSlide}
      />

      <SetlistModal
        modalTitle="Create New Setlist"
        isOpen={isAddSetlistOpen}
        onClose={() => setIsAddSetlistOpen(false)}
        setlistTitle={newSetlistTitle}
        setSetlistTitle={setNewSetlistTitle}
        songs={songs}
        items={selectedSetlistItems}
        setItems={setSelectedSetlistItems}
        onSubmit={handleAddSetlist}
        submitLabel="Save Setlist"
        presets={BACKGROUND_PRESETS}
      />

      <SetlistModal
        modalTitle="Edit Setlist"
        isOpen={Boolean(editingSetlist)}
        onClose={() => setEditingSetlist(null)}
        setlistTitle={editSetlistTitle}
        setSetlistTitle={setEditSetlistTitle}
        songs={songs}
        items={editSetlistItems}
        setItems={setEditSetlistItems}
        onSubmit={handleUpdateSetlist}
        submitLabel="Update Setlist"
        presets={BACKGROUND_PRESETS}
      />

      {presentingSlides && (
        <Presenter
          slides={presentingSlides}
          currentIdx={currentSlideIdx}
          setCurrentIdx={setCurrentSlideIdx}
          onClose={() => setPresentingSlides(null)}
          defaultBg={selectedBg}
          presets={BACKGROUND_PRESETS}
          customMediaUrl={customMediaUrl}
          uploadedMediaKind={uploadedMediaKind}
          customMediaFailed={customMediaFailed}
          setCustomMediaFailed={setCustomMediaFailed}
          overlayDarkness={overlayDarkness}
          slideFont={slideFont}
          fontSize={fontSize}
          fadeEnabled={fadeEnabled}
          showCcliFooter={showCcliFooter}
          churchCcliLicense={churchCcliLicense}
        />
      )}
    </div>
  );
}
