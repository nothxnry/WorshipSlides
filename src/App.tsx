import React, { useState, useEffect } from 'react';
import './styles.css';
// @ts-ignore
import { supabase } from './supabase';
// @ts-ignore
import appIconUrl from '../icon.png';
import { SettingsModal, SongModal, SetlistModal, formatLyricsForSlides } from './AppModals';
import { SetlistsView, SongsView } from './Views';
import { Presenter } from './Presenter';
import { parseCustomMedia } from './mediaHelper';
import {
  logProjectedSongs,
  getSongLicenses,
  setSongLicense,
  syncLicensesFromSongs,
  syncProjectionHistoryFromCloud,
} from './historyHelper';
import { parsePptxFile, downloadAsPptx } from './pptxHelper';
import { WORSHIP_FONTS } from './fonts';
import { splitLyricsWithSections } from './sectionHelper';
import { exportWorshipBundle, parseWorshipBundleFile } from './bundleHelper';
import { Music, ListMusic, Settings, LogOut, Sun, Moon, Download } from 'lucide-react';
// @ts-ignore
import pkg from '../package.json';

const CURRENT_APP_VERSION = pkg.version;
const RELEASES_PAGE_URL = ['https://github.com', 'nothxnry', 'WorshipSlides-Public', 'releases'].join('/');
const RELEASES_API_URL = ['https://github.com', 'repos', 'nothxnry', 'WorshipSlides-Public', 'releases', 'latest'].join('/');


const PRESET_BACKGROUNDS = [
  { id: 'rain', name: 'Raindrops on Glass', type: 'video', url: '', isLight: false },
  { id: 'clouds', name: 'Drifting Clouds', type: 'video', url: '', isLight: false },
  { id: 'stars', name: 'Slow Starry Sky', type: 'video', url: '', isLight: false },
  { id: 'waves', name: 'Calm Ocean Waves', type: 'video', url: '', isLight: false },
  { id: 'bokeh', name: 'Warm Worship Bokeh', type: 'video', url: '', isLight: false },
  { id: 'aurora', name: 'Northern Aurora', type: 'video', url: '', isLight: false },
  { id: 'embers', name: 'Floating Embers', type: 'video', url: '', isLight: false },
  { id: 'dust', name: 'Golden Dust Motes', type: 'video', url: '', isLight: false },
  { id: 'charcoal', name: 'Brushed Charcoal', type: 'gradient', className: 'bg-charcoal-grain', isLight: false },
  { id: 'slate', name: 'Dark Slate Stone', type: 'gradient', className: 'bg-dark-slate-stone', isLight: false },
  { id: 'linen', name: 'Midnight Linen', type: 'gradient', className: 'bg-midnight-linen', isLight: false },
  { id: 'paper', name: 'Textured Cream', type: 'gradient', className: 'bg-warm-paper-texture', isLight: true },
  { id: 'royal', name: 'Royal Sky', type: 'gradient', className: 'bg-royal-blue', isLight: false },
  { id: 'white', name: 'Crisp White & Blue', type: 'gradient', className: 'bg-pure-white', isLight: true },
];

const SLIDE_FONTS = WORSHIP_FONTS;

function BrandLogo({ size = 28 }: { size?: number }) {
  return (
    <img
      src={appIconUrl}
      alt=""
      width={size}
      height={size}
      style={{ borderRadius: Math.round(size * 0.24), objectFit: 'cover', display: 'block', flexShrink: 0 }}
    />
  );
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isMobile, setIsMobile] = useState<boolean>(() => window.innerWidth < 680);
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot' | 'recovery'>('signin');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [releaseInfo, setReleaseInfo] = useState<{
    winUrl: string;
    macUrl: string;
    linuxUrl: string;
    latestVersion: string;
    hasUpdate: boolean;
  }>({
    winUrl: RELEASES_PAGE_URL,
    macUrl: RELEASES_PAGE_URL,
    linuxUrl: RELEASES_PAGE_URL,
    latestVersion: '',
    hasUpdate: false,
  });

  const [activeTab, setActiveTab] = useState<'setlists' | 'songs'>('setlists');

  const [songs, setSongs] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('ws_cache_songs') || '[]');
    } catch {
      return [];
    }
  });
  const [setlists, setSetlists] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('ws_cache_setlists') || '[]');
    } catch {
      return [];
    }
  });
  const [searchQuery, setSearchQuery] = useState('');

  const [songBgMap, setSongBgMap] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('ws_song_bgs') || '{}');
    } catch {
      return {};
    }
  });

  const [openMenuSongId, setOpenMenuSongId] = useState<string | null>(null);
  const [editingSong, setEditingSong] = useState<any | null>(null);
  const [openMenuSetlistId, setOpenMenuSetlistId] = useState<string | null>(null);
  const [editingSetlist, setEditingSetlist] = useState<any | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [maxLinesPerSlide, setMaxLinesPerSlide] = useState<number>(4);
  const [showTitleSlides, setShowTitleSlides] = useState<boolean>(true);
  const [fadeEnabled, setFadeEnabled] = useState<boolean>(true);
  const [recordHistory, setRecordHistory] = useState<boolean>(() => {
    return localStorage.getItem('ws_record_history') !== 'false';
  });
  const [showCcliFooter, setShowCcliFooter] = useState<boolean>(() => {
    return localStorage.getItem('ws_show_ccli_footer') === 'true';
  });
  const [churchCcliLicense, setChurchCcliLicense] = useState<string>(() => {
    return localStorage.getItem('ws_church_ccli_license') || '';
  });

  const [selectedBg, setSelectedBg] = useState<any>(PRESET_BACKGROUNDS[0]);
  const [customMediaUrl, setCustomMediaUrl] = useState('');
  const [uploadedMediaKind, setUploadedMediaKind] = useState<'video' | 'image' | ''>('');
  const [customMediaFailed, setCustomMediaFailed] = useState(false);
  const [overlayDarkness] = useState(45);
  const [slideFont, setSlideFont] = useState(SLIDE_FONTS[0]);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('large');

  const [newSong, setNewSong] = useState<any | null>(null);
  const [showNewSetlist, setShowNewSetlist] = useState(false);
  const [newSetlistTitle, setNewSetlistTitle] = useState('');
  const [newSetlistItems, setNewSetlistItems] = useState<any[]>([]);

  const [presentingSlides, setPresentingSlides] = useState<any[] | null>(null);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);

  useEffect(() => {
    fetch(RELEASES_API_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.assets)) return;
        const assets: { name: string; browser_download_url: string }[] = data.assets;
        const latestVersion = (data.tag_name || '').replace(/^v/, '');
        const pageFallback = data.html_url || RELEASES_PAGE_URL;

        setReleaseInfo({
          winUrl: assets.find((a) => a.name.endsWith('.exe'))?.browser_download_url || pageFallback,
          macUrl: assets.find((a) => a.name.endsWith('.dmg'))?.browser_download_url || pageFallback,
          linuxUrl:
            assets.find((a) => a.name.endsWith('.AppImage'))?.browser_download_url ||
            assets.find((a) => a.name.endsWith('.deb'))?.browser_download_url ||
            pageFallback,
          latestVersion,
          hasUpdate: Boolean(latestVersion && latestVersion !== CURRENT_APP_VERSION),
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 680);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('ws_record_history', String(recordHistory));
  }, [recordHistory]);

  useEffect(() => {
    localStorage.setItem('ws_show_ccli_footer', String(showCcliFooter));
    localStorage.setItem('ws_church_ccli_license', churchCcliLicense);
  }, [showCcliFooter, churchCcliLicense]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const t = setTimeout(() => {
      supabase
        .from('church_settings')
        .upsert({
          user_id: userId,
          church_ccli_license: churchCcliLicense,
          show_ccli_footer: showCcliFooter,
          default_bg_id: selectedBg?.id || 'rain',
          slide_font_id: slideFont?.id || 'jost',
          max_lines_per_slide: maxLinesPerSlide,
          show_title_slides: showTitleSlides,
          fade_enabled: fadeEnabled,
          updated_at: new Date().toISOString(),
        })
        .then(() => {});
    }, 600);
    return () => clearTimeout(t);
  }, [
    session?.user?.id,
    churchCcliLicense,
    showCcliFooter,
    selectedBg?.id,
    slideFont?.id,
    maxLinesPerSlide,
    showTitleSlides,
    fadeEnabled,
  ]);

  useEffect(() => {
    supabase.auth.getSession().then((res: any) => setSession(res?.data?.session || null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((ev: any, s: any) => {
      setSession(s);
      if (ev === 'PASSWORD_RECOVERY') {
        setAuthMode('recovery');
        setAuthError('');
        setAuthNotice('Enter your new password below.');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session && authMode !== 'recovery') fetchData();
  }, [session, authMode]);

  useEffect(() => {
    if (!openMenuSongId && !openMenuSetlistId) return;
    const closeMenus = () => {
      setOpenMenuSongId(null);
      setOpenMenuSetlistId(null);
    };
    window.addEventListener('click', closeMenus);
    return () => window.removeEventListener('click', closeMenus);
  }, [openMenuSongId, openMenuSetlistId]);

  function handleChangeSongBg(songId: string, bgId: string) {
    const updated = { ...songBgMap, [songId]: bgId };
    setSongBgMap(updated);
    localStorage.setItem('ws_song_bgs', JSON.stringify(updated));
    supabase.from('songs').update({ default_bg_id: bgId }).eq('id', songId).then(() => {});
  }

  async function handleChangeSetlistItemBg(setlistItem: any, itemIdx: number, bgId: string) {
    const entries = [...(setlistItem.song_ids || [])];
    const target = entries[itemIdx];
    if (target && typeof target === 'object') {
      entries[itemIdx] = { ...target, bgId };
    } else {
      entries[itemIdx] = { type: 'song', id: target, bgId };
    }
    const updatedList = setlists.map((s) => (s.id === setlistItem.id ? { ...s, song_ids: entries } : s));
    setSetlists(updatedList);
    localStorage.setItem('ws_cache_setlists', JSON.stringify(updatedList));
    await supabase.from('setlist').update({ song_ids: entries }).eq('id', setlistItem.id);
  }

  async function fetchData() {
    const userId = session?.user?.id;
    const { data: songsData } = await supabase.from('songs').select('*').order('created_at', { ascending: false });
    const { data: setlistData } = await supabase.from('setlist').select('*').order('created_at', { ascending: false });
    if (songsData) {
      setSongs(songsData);
      localStorage.setItem('ws_cache_songs', JSON.stringify(songsData));
      syncLicensesFromSongs(songsData);

      const bgUpdates: Record<string, string> = { ...songBgMap };
      songsData.forEach((s: any) => {
        if (s.default_bg_id) bgUpdates[s.id] = s.default_bg_id;
      });
      setSongBgMap(bgUpdates);
      localStorage.setItem('ws_song_bgs', JSON.stringify(bgUpdates));
    }
    if (setlistData) {
      setSetlists(setlistData);
      localStorage.setItem('ws_cache_setlists', JSON.stringify(setlistData));
    }
    if (userId) {
      syncProjectionHistoryFromCloud(userId);
      const { data: cfg } = await supabase
        .from('church_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (cfg) {
        if (typeof cfg.church_ccli_license === 'string') setChurchCcliLicense(cfg.church_ccli_license);
        if (typeof cfg.show_ccli_footer === 'boolean') setShowCcliFooter(cfg.show_ccli_footer);
        if (typeof cfg.max_lines_per_slide === 'number') setMaxLinesPerSlide(cfg.max_lines_per_slide);
        if (typeof cfg.show_title_slides === 'boolean') setShowTitleSlides(cfg.show_title_slides);
        if (typeof cfg.fade_enabled === 'boolean') setFadeEnabled(cfg.fade_enabled);
        if (cfg.default_bg_id) {
          const foundBg = PRESET_BACKGROUNDS.find((b) => b.id === cfg.default_bg_id);
          if (foundBg) setSelectedBg(foundBg);
        }
        if (cfg.slide_font_id) {
          const foundFont = SLIDE_FONTS.find((f) => f.id === cfg.slide_font_id);
          if (foundFont) setSlideFont(foundFont);
        }
      }
    }
  }
    async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);

    if (authMode === 'forgot') {
      const redirectUrl = window.location.origin.startsWith('http')
        ? window.location.origin
        : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        redirectUrl ? { redirectTo: redirectUrl } : undefined
      );
      setAuthLoading(false);
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthNotice('Password reset link sent! Check your email inbox (and spam folder).');
      }
      return;
    }

    if (authMode === 'recovery') {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      setAuthLoading(false);
      if (error) {
        setAuthError(error.message);
      } else {
        setNewPassword('');
        setAuthMode('signin');
        setAuthNotice('Password updated! You are now signed in.');
      }
      return;
    }

    const { error } = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthLoading(false);
    if (error) {
      setAuthError(error.message);
    } else if (authMode === 'signup') {
      setAuthNotice('Account created! Check your email to confirm if required.');
    }
  }

  async function handleAddSong(e: React.FormEvent) {
    e.preventDefault();
    if (!newSong?.title?.trim()) return;
    const { data, error } = await supabase.from('songs').insert([{
      title: newSong.title,
      artist: newSong.artist,
      key: newSong.key,
      lyrics: formatLyricsForSlides(newSong.lyrics, maxLinesPerSlide),
      ccli_number: newSong.ccliNumber || '',
      copyright: newSong.copyright || '',
      user_id: session?.user?.id,
    }]).select();

    if (!error) {
      const createdId = data?.[0]?.id || newSong.title.trim();
      if (newSong.ccliNumber?.trim() || newSong.copyright?.trim()) {
        setSongLicense(createdId, {
          ccliNumber: newSong.ccliNumber,
          copyright: newSong.copyright,
        });
        setSongLicense(newSong.title.trim(), {
          ccliNumber: newSong.ccliNumber,
          copyright: newSong.copyright,
        });
      }
      setNewSong(null);
      fetchData();
    } else {
      alert('Error saving song: ' + error.message);
    }
  }

  async function handleUpdateSong(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSong?.title?.trim()) return;
    const { error } = await supabase.from('songs').update({
      title: editingSong.title,
      artist: editingSong.artist,
      key: editingSong.key,
      lyrics: formatLyricsForSlides(editingSong.lyrics, maxLinesPerSlide),
      ccli_number: editingSong.ccliNumber || '',
      copyright: editingSong.copyright || '',
    }).eq('id', editingSong.id);

    if (!error) {
      setSongLicense(editingSong.id, {
        ccliNumber: editingSong.ccliNumber || '',
        copyright: editingSong.copyright || '',
      });
      setEditingSong(null);
      fetchData();
    } else {
      alert('Error updating song: ' + error.message);
    }
  }

  async function handleDeleteSong(songId: string) {
    const { error } = await supabase.from('songs').delete().eq('id', songId);
    if (!error) fetchData();
    else alert('Error deleting song: ' + error.message);
  }

  async function handleCreateSetlist(e: React.FormEvent) {
    e.preventDefault();
    if (!newSetlistTitle.trim()) return;
    const { error } = await supabase.from('setlist').insert([{
      title: newSetlistTitle,
      song_ids: newSetlistItems,
      user_id: session?.user?.id,
    }]);
    if (!error) {
      setShowNewSetlist(false);
      fetchData();
    } else {
      alert('Error saving setlist: ' + error.message);
    }
  }

  async function handleUpdateSetlist(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSetlist?.title?.trim()) return;
    const { error } = await supabase.from('setlist').update({
      title: editingSetlist.title,
      song_ids: editingSetlist.song_ids || [],
    }).eq('id', editingSetlist.id);
    if (!error) {
      setEditingSetlist(null);
      fetchData();
    } else {
      alert('Error updating setlist: ' + error.message);
    }
  }

  async function handleDeleteSetlist(setlistId: string) {
    const { error } = await supabase.from('setlist').delete().eq('id', setlistId);
    if (!error) fetchData();
    else alert('Error deleting setlist: ' + error.message);
  }

  async function handleImportPptxToSetlist(file: File) {
    try {
      const slides = await parsePptxFile(file);
      if (slides.length === 0) {
        alert('No readable slides were found in that .pptx file.');
        return;
      }
      const deckName = file.name.replace(/\.pptx$/i, '');
      const customItems = slides.map((s) => {
        const hasOrigBg = Boolean(s.backgroundDataUrl || s.backgroundColor);
        return {
          type: 'custom',
          heading: s.title,
          body: s.body,
          position: 'center',
          originalBgUrl: s.backgroundDataUrl || '',
          originalBgColor: s.backgroundColor || '',
          bgId: hasOrigBg ? 'pptx-original' : '',
        };
      });
      const { error } = await supabase.from('setlist').insert([{
        title: deckName,
        song_ids: customItems,
        user_id: session?.user?.id,
      }]);
      if (!error) {
        fetchData();
      } else {
        alert('Error importing PowerPoint setlist: ' + error.message);
      }
    } catch {
      alert('Could not read that .pptx file—make sure it is a standard PowerPoint .pptx presentation.');
    }
  }

  async function handleImportPptxAsSong(file: File) {
    try {
      const slides = await parsePptxFile(file);
      if (slides.length === 0) {
        alert('No readable text slides were found in that .pptx file.');
        return;
      }
      const songName = file.name.replace(/\.pptx$/i, '');
      const lyricsText = slides
        .map((s) => [s.title, s.body].filter(Boolean).join('\n'))
        .join('\n\n');
      setNewSong({
        title: songName,
        artist: '',
        key: '',
        ccliNumber: '',
        copyright: '',
        lyrics: lyricsText,
      });
    } catch {
      alert('Could not read that .pptx file—make sure it is a standard PowerPoint .pptx presentation.');
    }
  }

  function handleExportSetlistPptx(setlistItem: any) {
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
            // Offline mode fallback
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
      localStorage.setItem('ws_cache_songs', JSON.stringify(updatedSongsList));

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
        // Offline mode fallback
      }

      const nextSetlists = [offlineSetlist, ...setlists];
      setSetlists(nextSetlists);
      localStorage.setItem('ws_cache_setlists', JSON.stringify(nextSetlists));
    } catch (err: any) {
      alert(err?.message || 'Could not import that .worship bundle file.');
    }
  }

    const out: Array<{ title: string; body: string; isTitle?: boolean }> = [];
    (setlistItem.song_ids || []).forEach((entry: any) => {
      if (entry && typeof entry === 'object' && entry.type === 'custom') {
        const bodyText = Array.isArray(entry.elements) && entry.elements.length > 0
          ? entry.elements.slice(1).map((el: any) => el.text).join('\n')
          : (entry.isCountdown ? 'Countdown Slide' : (entry.body || ''));
        out.push({
          title: entry.heading || '',
          body: bodyText,
          isTitle: false,
        });
      } else {
        const songId = entry && typeof entry === 'object' ? entry.id : entry;
        const song = songs.find((s) => s.id === songId);
        if (song) {
          if (showTitleSlides) {
            out.push({ title: song.title, body: song.artist || '', isTitle: true });
          }
          formatLyricsForSlides(song.lyrics || '', maxLinesPerSlide)
            .split('\n\n')
            .filter(Boolean)
            .forEach((stanza: string) => out.push({ title: '', body: stanza, isTitle: false }));
        }
      }
    });
    downloadAsPptx(setlistItem.title || 'WorshipSlides-Setlist', out);
  }

  function handleExportSongPptx(song: any) {
    const out: Array<{ title: string; body: string; isTitle?: boolean }> = [];
    if (showTitleSlides) {
      out.push({ title: song.title, body: song.artist || '', isTitle: true });
    }
    formatLyricsForSlides(song.lyrics || '', maxLinesPerSlide)
      .split('\n\n')
      .filter(Boolean)
      .forEach((stanza: string) => out.push({ title: '', body: stanza, isTitle: false }));
    downloadAsPptx(song.title || 'WorshipSlides-Song', out);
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
            // Offline mode fallback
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
      localStorage.setItem('ws_cache_songs', JSON.stringify(updatedSongsList));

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
        // Offline mode fallback
      }

      const nextSetlists = [offlineSetlist, ...setlists];
      setSetlists(nextSetlists);
      localStorage.setItem('ws_cache_setlists', JSON.stringify(nextSetlists));
    } catch (err: any) {
      alert(err?.message || 'Could not import that .worship bundle file.');
    }
  }

  function buildSlidesForSong(song: any, bgId = '') {
   
    const effectiveBgId = bgId || songBgMap[song.id] || song.default_bg_id || '';
    const licenses = getSongLicenses();
    const meta = licenses[song.id] || licenses[song.title] || {};
    const ccliNumber = song.ccli_number || song.ccliNumber || meta.ccliNumber || '';
    const copyright = song.copyright || meta.copyright || '';

    const slides: any[] = [];
    if (showTitleSlides) {
      slides.push({
        title: song.title,
        subtitle: song.artist || '',
        isTitleSlide: true,
        sectionLabel: 'Title',
        sectionColor: '#3B82F6',
        bgId: effectiveBgId,
        ccliNumber,
        copyright,
      });
    }

    const parsedSlides = splitLyricsWithSections(song.lyrics || '', maxLinesPerSlide);
    parsedSlides.forEach((p) => {
      slides.push({
        title: song.title,
        text: p.text,
        sectionLabel: p.sectionLabel,
        sectionColor: p.sectionColor,
        isTitleSlide: false,
        bgId: effectiveBgId,
        ccliNumber,
        copyright,
      });
    });
    return slides;
  }

  function startPresentationFromSetlist(setlistItem: any) {
    const slides: any[] = [];
    const projectedSongs: any[] = [];

    (setlistItem.song_ids || []).forEach((entry: any) => {
      if (entry && typeof entry === 'object' && entry.type === 'custom') {
        slides.push({
          title: entry.heading || setlistItem.title,
          heading: entry.heading,
          text: entry.body,
          elements: entry.elements || undefined,
          isCustomSlide: true,
          isCountdown: Boolean(entry.isCountdown),
          durationSeconds: entry.durationSeconds || 300,
          position: entry.position || 'center',
          originalBgUrl: entry.originalBgUrl || '',
          originalBgColor: entry.originalBgColor || '',
          bgId: entry.bgId || '',
          audioUrl: entry.audioUrl || '',
          audioName: entry.audioName || '',
          audioLoop: entry.audioLoop !== false,
        });
      } else {
        const songId = entry && typeof entry === 'object' ? entry.id : entry;
        const bgId = entry && typeof entry === 'object' ? (entry.bgId || '') : '';
        const song = songs.find((s) => s.id === songId);
        if (song) {
          projectedSongs.push(song);
          const songSlides = buildSlidesForSong(song, bgId);
          if (songSlides.length > 0 && (entry?.audioUrl || song.audioUrl)) {
            songSlides[0].audioUrl = entry?.audioUrl || song.audioUrl;
            songSlides[0].audioName = entry?.audioName || song.audioName || song.title;
            songSlides[0].audioLoop = true;
          }
          slides.push(...songSlides);
        }
      }
    });

    if (slides.length > 0) {
      if (recordHistory && projectedSongs.length > 0) {
        logProjectedSongs(projectedSongs, setlistItem.title, session?.user?.id);
      }
      setCurrentSlideIdx(0);
      setPresentingSlides(slides);
    } else {
      alert('This setlist is empty—click the 3 dots to edit it and add songs or custom slides.');
    }
  }

  function startSingleSongPresentation(song: any) {
    const slides = buildSlidesForSong(song, songBgMap[song.id] || '');
    if (slides.length > 0) {
      if (recordHistory) {
        logProjectedSongs([song], 'Single Song', session?.user?.id);
      }
      setCurrentSlideIdx(0);
      setPresentingSlides(slides);
    }
  }

  const parsedCustom = parseCustomMedia(customMediaUrl, uploadedMediaKind);
  const hasValidCustomMedia = parsedCustom.kind !== 'none' && !customMediaFailed;
  const hasMediaBackground = Boolean(hasValidCustomMedia || selectedBg.type === 'video');

  if (presentingSlides) {
    return (
      <Presenter
        slides={presentingSlides}
        currentIdx={currentSlideIdx}
        setCurrentIdx={setCurrentSlideIdx}
        onClose={() => setPresentingSlides(null)}
        defaultBg={selectedBg}
        presets={PRESET_BACKGROUNDS}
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
    );
  }

  if (!session || authMode === 'recovery') {
    const isWebBrowser = !window.location.protocol.startsWith('file');

    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', position: 'relative' }}>
        <button
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="liquid-glass"
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', padding: '0.6rem', borderRadius: '0.8rem', color: 'var(--ink)', display: 'flex' }}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div className="liquid-glass" style={{ width: '100%', maxWidth: '400px', borderRadius: '1.5rem', padding: '2.5rem 2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <BrandLogo size={46} />
            </div>
            <h1 className="font-display" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--ink)' }}>
              {authMode === 'recovery'
                ? 'Set new password'
                : authMode === 'forgot'
                ? 'Reset password'
                : authMode === 'signup'
                ? 'Create an account'
                : 'WorshipSlides'}
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: '0.35rem' }}>
              {authMode === 'recovery'
                ? 'Choose a new password for your account'
                : authMode === 'forgot'
                ? 'Enter your email and we will send a reset link'
                : authMode === 'signup'
                ? 'Set up your worship projection workspace'
                : 'Sign in to manage setlists and live slides'}
            </p>
          </div>

          {authError && (
            <div style={{ marginBottom: '1.25rem', padding: '0.75rem 1rem', borderRadius: '0.75rem', background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#EF4444', fontSize: '0.825rem' }}>
              {authError}
            </div>
          )}

          {authNotice && (
            <div style={{ marginBottom: '1.25rem', padding: '0.75rem 1rem', borderRadius: '0.75rem', background: 'rgba(22,163,74,0.12)', border: '1px solid rgba(22,163,74,0.35)', color: '#16A34A', fontSize: '0.825rem' }}>
              {authNotice}
            </div>
          )}

          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {authMode === 'recovery' ? (
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--muted)', marginBottom: '0.35rem' }}>New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>
            ) : (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--muted)', marginBottom: '0.35rem' }}>Email address</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@church.org" />
                </div>

                {authMode !== 'forgot' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--muted)' }}>Password</label>
                      {authMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => { setAuthMode('forgot'); setAuthError(''); setAuthNotice(''); }}
                          style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600 }}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                  </div>
                )}
              </>
            )}

            <button type="submit" disabled={authLoading} style={{ marginTop: '0.5rem', width: '100%', padding: '0.75rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.9rem' }}>
              {authLoading
                ? 'Please wait...'
                : authMode === 'recovery'
                ? 'Update Password'
                : authMode === 'forgot'
                ? 'Send Reset Link'
                : authMode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-outer)', textAlign: 'center' }}>
            {authMode === 'forgot' || authMode === 'recovery' ? (
              <button
                type="button"
                onClick={() => { setAuthMode('signin'); setAuthError(''); setAuthNotice(''); }}
                style={{ fontSize: '0.85rem', color: 'var(--accent)', fontWeight: 600 }}
              >
                Back to Sign in
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setAuthError(''); setAuthNotice(''); }}
                style={{ fontSize: '0.85rem', color: 'var(--muted)' }}
              >
                {authMode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{authMode === 'signup' ? 'Sign in' : 'Sign up'}</span>
              </button>
            )}
          </div>

          {isWebBrowser && (
            <div style={{ marginTop: '1.1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-outer)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
                Download Desktop App
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'center' }}>
                <a
                  href={releaseInfo.winUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="liquid-pill"
                  style={{ flex: '1 1 30%', padding: '0.45rem 0.55rem', borderRadius: '0.65rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink)', textDecoration: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}
                >
                  Windows (.exe)
                </a>
                <a
                  href={releaseInfo.macUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="liquid-pill"
                  style={{ flex: '1 1 30%', padding: '0.45rem 0.55rem', borderRadius: '0.65rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink)', textDecoration: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}
                >
                  macOS (.dmg)
                </a>
                <a
                  href={releaseInfo.linuxUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="liquid-pill"
                  style={{ flex: '1 1 30%', padding: '0.45rem 0.55rem', borderRadius: '0.65rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink)', textDecoration: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}
                >
                  Linux (.AppImage)
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const filteredSongs = songs.filter((s) =>
    (s.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.artist || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isDesktopApp = window.location.protocol.startsWith('file');
  const getPlatformUpdateUrl = () => {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) return releaseInfo.winUrl;
    if (ua.includes('mac')) return releaseInfo.macUrl;
    if (ua.includes('linux')) return releaseInfo.linuxUrl;
    return RELEASES_PAGE_URL;
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', color: 'var(--ink)' }}>
      <header className="liquid-glass" style={{ position: 'sticky', top: 0, zIndex: 20, borderTop: 'none', borderLeft: 'none', borderRight: 'none' }}>
        <div style={{
          maxWidth: '58rem',
          margin: '0 auto',
          padding: isMobile ? '0.65rem 0.85rem' : '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'nowrap',
          gap: isMobile ? '0.45rem' : '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.65rem' : '1.25rem', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexShrink: 0 }}>
              <BrandLogo size={isMobile ? 26 : 28} />
              {!isMobile && (
                <span className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700 }}>WorshipSlides</span>
              )}
            </div>

            <nav className="liquid-pill" style={{ display: 'flex', padding: '0.2rem', borderRadius: '0.75rem', gap: '0.15rem', flexShrink: 0 }}>
              <button
                onClick={() => setActiveTab('setlists')}
                style={{
                  padding: isMobile ? '0.35rem 0.65rem' : '0.4rem 0.9rem',
                  borderRadius: '0.55rem',
                  fontSize: isMobile ? '0.78rem' : '0.85rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap',
                  background: activeTab === 'setlists' ? 'var(--surface-solid)' : 'transparent',
                  color: activeTab === 'setlists' ? 'var(--ink)' : 'var(--muted)',
                  boxShadow: activeTab === 'setlists' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
                }}
              >
                <ListMusic size={14} /> Setlists
              </button>
              <button
                onClick={() => setActiveTab('songs')}
                style={{
                  padding: isMobile ? '0.35rem 0.65rem' : '0.4rem 0.9rem',
                  borderRadius: '0.55rem',
                  fontSize: isMobile ? '0.78rem' : '0.85rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap',
                  background: activeTab === 'songs' ? 'var(--surface-solid)' : 'transparent',
                  color: activeTab === 'songs' ? 'var(--ink)' : 'var(--muted)',
                  boxShadow: activeTab === 'songs' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
                }}
              >
                <Music size={14} /> Songs ({songs.length})
              </button>
            </nav>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.35rem' : '0.5rem', flexShrink: 0 }}>
            {isDesktopApp && releaseInfo.hasUpdate && (
              <a
                href={getPlatformUpdateUrl()}
                target="_blank"
                rel="noreferrer"
                title={`Download WorshipSlides v${releaseInfo.latestVersion}`}
                style={{
                  padding: isMobile ? '0.35rem 0.55rem' : '0.38rem 0.75rem',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  background: 'var(--accent)',
                  color: 'var(--accent-text)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                <Download size={13} />
                {isMobile ? `v${releaseInfo.latestVersion}` : `Update v${releaseInfo.latestVersion}`}
              </a>
            )}
            {!recordHistory && !isMobile && (
              <button
                onClick={() => setRecordHistory(true)}
                title="Click to resume logging projected songs"
                style={{ padding: '0.35rem 0.7rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: 'rgba(245,158,11,0.16)', color: '#D97706', border: '1px solid rgba(245,158,11,0.35)', whiteSpace: 'nowrap' }}
              >
                Practice Mode
              </button>
            )}
            <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} className="liquid-pill" style={{ padding: '0.45rem', borderRadius: '0.65rem', color: 'var(--ink)', display: 'flex' }}>
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="liquid-pill"
              style={{
                padding: isMobile ? '0.45rem' : '0.5rem 0.85rem',
                borderRadius: '0.65rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <Settings size={15} /> {!isMobile && 'Settings'}
            </button>
            <button onClick={() => supabase.auth.signOut()} style={{ padding: '0.45rem', borderRadius: '0.65rem', color: 'var(--muted)', display: 'flex' }}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, maxWidth: '58rem', width: '100%', margin: '0 auto', padding: isMobile ? '1.5rem 1rem' : '2.5rem 1.5rem' }}>
        {activeTab === 'setlists' ? (
          <SetlistsView
            setlists={setlists}
            songs={songs}
            selectedBg={selectedBg}
            hasValidCustomMedia={hasValidCustomMedia}
            maxLinesPerSlide={maxLinesPerSlide}
            onNewSetlist={() => { setNewSetlistTitle(''); setNewSetlistItems([]); setShowNewSetlist(true); }}
            onPresentSetlist={startPresentationFromSetlist}
            openMenuSetlistId={openMenuSetlistId}
            setOpenMenuSetlistId={setOpenMenuSetlistId}
            setOpenMenuSongId={setOpenMenuSongId}
            onEditSetlist={(item: any) => setEditingSetlist({ ...item, song_ids: item.song_ids || [] })}
            onDeleteSetlist={handleDeleteSetlist}
            presets={PRESET_BACKGROUNDS}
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
            onNewSong={() => setNewSong({ title: '', artist: '', key: '', ccliNumber: '', copyright: '', lyrics: '' })}
            onPresentSong={startSingleSongPresentation}
            openMenuSongId={openMenuSongId}
            setOpenMenuSongId={setOpenMenuSongId}
            setOpenMenuSetlistId={setOpenMenuSetlistId}
            onEditSong={(song: any) => {
              const meta = getSongLicenses()[song.id] || getSongLicenses()[song.title] || {};
              setEditingSong({
                ...song,
                ccliNumber: song.ccli_number || meta.ccliNumber || '',
                copyright: song.copyright || meta.copyright || '',
              });
            }}
            onDeleteSong={handleDeleteSong}
            presets={PRESET_BACKGROUNDS}
            songBgMap={songBgMap}
            onChangeSongBg={handleChangeSongBg}
            selectedBg={selectedBg}
            onImportPptxAsSong={handleImportPptxAsSong}
            onExportSongPptx={handleExportSongPptx}
          />
        )}
      </main>

      <SettingsModal
        show={showSettings}
        onClose={() => setShowSettings(false)}
        selectedBg={selectedBg}
        setSelectedBg={setSelectedBg}
        presets={PRESET_BACKGROUNDS}
        customMediaUrl={customMediaUrl}
        setCustomMediaUrl={setCustomMediaUrl}
        uploadedMediaKind={uploadedMediaKind}
        setUploadedMediaKind={setUploadedMediaKind}
        customMediaFailed={customMediaFailed}
        setCustomMediaFailed={setCustomMediaFailed}
        overlayDarkness={overlayDarkness}
        slideFont={slideFont}
        setSlideFont={setSlideFont}
        fonts={SLIDE_FONTS}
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
        title="Add Song"
        song={newSong}
        setSong={setNewSong}
        onSubmit={handleAddSong}
        onClose={() => setNewSong(null)}
        submitLabel="Save Song"
        maxLinesPerSlide={maxLinesPerSlide}
      />

      <SongModal
        title="Rename / Edit Song"
        song={editingSong}
        setSong={setEditingSong}
        onSubmit={handleUpdateSong}
        onClose={() => setEditingSong(null)}
        submitLabel="Save Changes"
        maxLinesPerSlide={maxLinesPerSlide}
      />

      <SetlistModal
        modalTitle="New Setlist"
        isOpen={showNewSetlist}
        onClose={() => setShowNewSetlist(false)}
        setlistTitle={newSetlistTitle}
        setSetlistTitle={setNewSetlistTitle}
        songs={songs}
        items={newSetlistItems}
        setItems={setNewSetlistItems}
        onSubmit={handleCreateSetlist}
        submitLabel="Save Setlist"
        presets={PRESET_BACKGROUNDS}
      />

      <SetlistModal
        modalTitle="Rename / Edit Setlist"
        isOpen={Boolean(editingSetlist)}
        onClose={() => setEditingSetlist(null)}
        setlistTitle={editingSetlist?.title || ''}
        setSetlistTitle={(val: string) => setEditingSetlist({ ...editingSetlist, title: val })}
        songs={songs}
        items={editingSetlist?.song_ids || []}
        setItems={(updated: any[]) => setEditingSetlist({ ...editingSetlist, song_ids: updated })}
        onSubmit={handleUpdateSetlist}
        submitLabel="Save Setlist Changes"
        presets={PRESET_BACKGROUNDS}
      />
    </div>
  );
}

