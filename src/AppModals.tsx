import React, { useState, useRef, useEffect } from 'react';
import { X, Plus, Film, Type, Check, Sparkles, Settings, Monitor, Scissors, Sun, Moon, Search, Upload, BarChart3, Download, Trash2, Tag, Music, BookOpen } from 'lucide-react';
import { MotionCanvas } from './MotionCanvas';
import { MediaBg } from './mediaHelper';
import { getProjectionHistory, clearProjectionHistory, getSongLicenses, setSongLicense } from './historyHelper';
import { lookupSongMetadataAndLyrics } from './ccliAutoTag';
import { CustomSlideEditor } from './CustomSlideEditor';
import { fetchBibleSlides } from './bibleHelper';
import { parseChordProFileText } from './chordHelper';

export function formatLyricsForSlides(raw: string, maxLines = 4): string {
  if (!raw) return '';
  const cleaned = raw
    .split('\r\n')
    .join('\n')
    .trim();

  const blocks = cleaned
    .split('\n\n')
    .map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0);

  const slides: string[] = [];
  blocks.forEach((lines) => {
    for (let i = 0; i < lines.length; i += maxLines) {
      slides.push(lines.slice(i, i + maxLines).join('\n'));
    }
  });

  return slides.join('\n\n');
}

export function SettingsModal({
  show, onClose, selectedBg, setSelectedBg, presets,
  customMediaUrl, setCustomMediaUrl, uploadedMediaKind, setUploadedMediaKind,
  customMediaFailed, setCustomMediaFailed,
  overlayDarkness, slideFont, setSlideFont, fonts, fontSize, setFontSize,
  hasMediaBackground, hasValidCustomMedia,
  theme, setTheme, maxLinesPerSlide, setMaxLinesPerSlide, showTitleSlides, setShowTitleSlides,
  fadeEnabled, setFadeEnabled, recordHistory, setRecordHistory,
  showCcliFooter, setShowCcliFooter, churchCcliLicense, setChurchCcliLicense,
  songs = []
}: any) {
  const [settingsTab, setSettingsTab] = useState<'projection' | 'general' | 'ccli' | 'details'>('projection');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [historyFilter, setHistoryFilter] = useState('');
  const [ccliFilter, setCcliFilter] = useState('');
  const [historyVersion, setHistoryVersion] = useState(0);
  const [licenses, setLicenses] = useState(() => getSongLicenses());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (show) setLicenses(getSongLicenses());
  }, [show]);

  if (!show) return null;

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const kind = isVideo ? 'video' : 'image';
    setUploadedFileName(file.name);
    setUploadedMediaKind(kind);
    setCustomMediaFailed(false);

    if (!isVideo && file.size < 2.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setCustomMediaUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const objectUrl = URL.createObjectURL(file);
      setCustomMediaUrl(objectUrl);
    }
  }

  function handleLicenseChange(songId: string, field: 'ccliNumber' | 'copyright', value: string) {
    const current = licenses[songId] || { ccliNumber: '', copyright: '' };
    const updated = { ...current, [field]: value };
    setSongLicense(songId, updated);
    setLicenses({ ...licenses, [songId]: updated });
  }

  const historyLogs = settingsTab === 'details' ? getProjectionHistory() : [];
  const filteredLogs = historyLogs.filter(
    (entry) =>
      entry.title.toLowerCase().includes(historyFilter.toLowerCase()) ||
      entry.source.toLowerCase().includes(historyFilter.toLowerCase()) ||
      (entry.ccliNumber || '').toLowerCase().includes(historyFilter.toLowerCase()) ||
      (entry.copyright || '').toLowerCase().includes(historyFilter.toLowerCase())
  );

  const songCountsMap = new Map<string, { title: string; artist: string; ccli: string; copyright: string; count: number; lastPlayed: number }>();
  historyLogs.forEach((entry) => {
    const liveMeta = (entry.songId && licenses[entry.songId]) || licenses[entry.title] || {};
    const effectiveCcli = entry.ccliNumber || liveMeta.ccliNumber || '';
    const effectiveCopy = entry.copyright || liveMeta.copyright || '';
    const key = effectiveCcli ? `ccli:${effectiveCcli}` : `title:${entry.title.toLowerCase()}`;
    const prev = songCountsMap.get(key);
    if (!prev) {
      songCountsMap.set(key, {
        title: entry.title,
        artist: entry.artist || '',
        ccli: effectiveCcli,
        copyright: effectiveCopy,
        count: 1,
        lastPlayed: entry.timestamp,
      });
    } else {
      prev.count += 1;
      if (!prev.ccli && effectiveCcli) prev.ccli = effectiveCcli;
      if (!prev.copyright && effectiveCopy) prev.copyright = effectiveCopy;
      if (entry.timestamp > prev.lastPlayed) prev.lastPlayed = entry.timestamp;
    }
  });
  const topSongs = Array.from(songCountsMap.values()).sort((a, b) => b.count - a.count);

  function exportHistoryCsv() {
    const rows = [
      ['Date', 'Time', 'Song Title', 'Artist', 'CCLI Number', 'Copyright Tag', 'Setlist / Source'],
      ...historyLogs.map((l) => {
        const d = new Date(l.timestamp);
        const liveMeta = (l.songId && licenses[l.songId]) || licenses[l.title] || {};
        const ccli = l.ccliNumber || liveMeta.ccliNumber || '';
        const copy = l.copyright || liveMeta.copyright || '';
        return [
          d.toLocaleDateString(),
          d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          `"${(l.title || '').replace(/"/g, '""')}"`,
          `"${(l.artist || '').replace(/"/g, '""')}"`,
          `"${ccli.replace(/"/g, '""')}"`,
          `"${copy.replace(/"/g, '""')}"`,
          `"${(l.source || '').replace(/"/g, '""')}"`,
        ];
      }),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `worshipslides-ccli-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const filteredSongsForCcli = songs.filter(
    (s: any) =>
      (s.title || '').toLowerCase().includes(ccliFilter.toLowerCase()) ||
      (s.artist || '').toLowerCase().includes(ccliFilter.toLowerCase()) ||
      (licenses[s.id]?.ccliNumber || '').includes(ccliFilter)
  );

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="liquid-modal" style={{ borderRadius: '1.35rem', maxWidth: '580px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>Settings & CCLI Details</h2>
          <button onClick={onClose} style={{ color: 'var(--muted)', padding: '0.25rem' }}><X size={20} /></button>
        </div>

        <div className="liquid-pill" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', padding: '0.25rem', borderRadius: '0.8rem', gap: '0.2rem', marginBottom: '1.35rem' }}>
          <button
            type="button"
            onClick={() => setSettingsTab('general')}
            style={{
              padding: '0.5rem 0.4rem', borderRadius: '0.6rem', fontSize: '0.78rem', fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
              background: settingsTab === 'general' ? 'var(--surface-solid)' : 'transparent',
              color: settingsTab === 'general' ? 'var(--ink)' : 'var(--muted)',
              boxShadow: settingsTab === 'general' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            <Settings size={13} /> General
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab('projection')}
            style={{
              padding: '0.5rem 0.4rem', borderRadius: '0.6rem', fontSize: '0.78rem', fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
              background: settingsTab === 'projection' ? 'var(--surface-solid)' : 'transparent',
              color: settingsTab === 'projection' ? 'var(--ink)' : 'var(--muted)',
              boxShadow: settingsTab === 'projection' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            <Monitor size={13} /> Screen
          </button>
          <button
            type="button"
            onClick={() => { setLicenses(getSongLicenses()); setSettingsTab('ccli'); }}
            style={{
              padding: '0.5rem 0.4rem', borderRadius: '0.6rem', fontSize: '0.78rem', fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
              background: settingsTab === 'ccli' ? 'var(--surface-solid)' : 'transparent',
              color: settingsTab === 'ccli' ? 'var(--ink)' : 'var(--muted)',
              boxShadow: settingsTab === 'ccli' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            <Tag size={13} /> CCLI Tags
          </button>
          <button
            type="button"
            onClick={() => { setLicenses(getSongLicenses()); setSettingsTab('details'); }}
            style={{
              padding: '0.5rem 0.4rem', borderRadius: '0.6rem', fontSize: '0.78rem', fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
              background: settingsTab === 'details' ? 'var(--surface-solid)' : 'transparent',
              color: settingsTab === 'details' ? 'var(--ink)' : 'var(--muted)',
              boxShadow: settingsTab === 'details' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            <BarChart3 size={13} /> History
          </button>
        </div>

        {settingsTab === 'ccli' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
              Assign a <strong>CCLI Song #</strong> and <strong>Copyright tag</strong> to each song. These tags automatically appear in your 2-year projection history and CSV reports.
            </div>

            <div style={{ position: 'relative' }}>
              <Search size={14} color="var(--muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search songs or CCLI numbers..."
                value={ccliFilter}
                onChange={(e) => setCcliFilter(e.target.value)}
                style={{ paddingLeft: '2.25rem', paddingTop: '0.5rem', paddingBottom: '0.5rem', fontSize: '0.82rem' }}
              />
            </div>

            <div style={{ maxHeight: '320px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {filteredSongsForCcli.length === 0 ? (
                <div style={{ padding: '1.25rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--muted)' }}>
                  No songs found. Add songs in your Songs library first!
                </div>
              ) : (
                filteredSongsForCcli.map((s: any) => {
                  const meta = licenses[s.id] || licenses[s.title] || { ccliNumber: '', copyright: '' };
                  return (
                    <div key={s.id} style={{ padding: '0.8rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{s.title}</span>
                        {s.artist && <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{s.artist}</span>}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '0.5rem' }}>
                        <input
                          type="text"
                          placeholder="CCLI # (e.g. 7067555)"
                          value={meta.ccliNumber || ''}
                          onChange={(e) => handleLicenseChange(s.id, 'ccliNumber', e.target.value)}
                          style={{ padding: '0.4rem 0.65rem', fontSize: '0.78rem' }}
                        />
                        <input
                          type="text"
                          placeholder="Copyright (e.g. © 2018 Bethel Music)"
                          value={meta.copyright || ''}
                          onChange={(e) => handleLicenseChange(s.id, 'copyright', e.target.value)}
                          style={{ padding: '0.4rem 0.65rem', fontSize: '0.78rem' }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : settingsTab === 'details' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }} data-v={historyVersion}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '0.8rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent)' }}>{historyLogs.length}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Total Projections (2 Yr)</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '0.8rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--ink)' }}>{topSongs.length}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Unique Songs Used</div>
              </div>
              <div style={{ padding: '0.75rem', borderRadius: '0.8rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--ink)' }}>
                  {topSongs.filter((t) => Boolean(t.ccli)).length}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Tagged CCLI Songs</div>
              </div>
            </div>

            {topSongs.length > 0 && (
              <div style={{ padding: '0.85rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)', marginBottom: '0.5rem' }}>
                  CCLI & Song Usage Summary (Last 2 Years)
                </div>
                <div style={{ maxHeight: '145px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {topSongs.map((s, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', paddingBottom: '0.35rem', borderBottom: '1px solid var(--border-outer)', gap: '0.5rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600 }}>{s.title}</span>
                          {s.ccli && (
                            <span style={{ padding: '0.1rem 0.45rem', borderRadius: '0.35rem', background: 'var(--surface-subtle)', border: '1px solid var(--border-outer)', fontSize: '0.7rem', fontWeight: 600 }}>
                              CCLI #{s.ccli}
                            </span>
                          )}
                        </div>
                        {s.copyright && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: '0.1rem' }}>{s.copyright}</div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Last: {new Date(s.lastPlayed).toLocaleDateString()}</span>
                        <span style={{ padding: '0.15rem 0.55rem', borderRadius: '999px', background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 700, fontSize: '0.72rem' }}>
                          {s.count}x
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)' }}>Projection Log (Songs, CCLI & Setlists)</span>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {historyLogs.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={exportHistoryCsv}
                        style={{ padding: '0.3rem 0.6rem', borderRadius: '0.5rem', fontSize: '0.72rem', fontWeight: 600, background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <Download size={12} /> Export CCLI CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Clear all 2-year song projection history?')) {
                            clearProjectionHistory();
                            setHistoryVersion((v) => v + 1);
                          }
                        }}
                        style={{ padding: '0.3rem 0.5rem', borderRadius: '0.5rem', fontSize: '0.72rem', color: '#EF4444', border: '1px solid var(--border-outer)', display: 'flex', alignItems: 'center' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
                <Search size={13} color="var(--muted)" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Filter by song, CCLI #, copyright, or setlist..."
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  style={{ paddingLeft: '2.1rem', paddingTop: '0.45rem', paddingBottom: '0.45rem', fontSize: '0.8rem' }}
                />
              </div>

              <div style={{ maxHeight: '165px', overflowY: 'auto', border: '1px solid var(--border-outer)', borderRadius: '0.8rem', background: 'var(--surface-solid)' }}>
                {filteredLogs.length === 0 ? (
                  <div style={{ padding: '1.25rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--muted)' }}>
                    No projected songs recorded yet. Present any song or setlist to start tracking!
                  </div>
                ) : (
                  filteredLogs.map((entry) => {
                    const liveMeta = (entry.songId && licenses[entry.songId]) || licenses[entry.title] || {};
                    const ccli = entry.ccliNumber || liveMeta.ccliNumber || '';
                    const copy = entry.copyright || liveMeta.copyright || '';
                    return (
                      <div key={entry.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.85rem', borderBottom: '1px solid var(--border-outer)', fontSize: '0.8rem', gap: '0.5rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600 }}>{entry.title}</span>
                            {ccli && (
                              <span style={{ fontSize: '0.68rem', fontWeight: 600, padding: '0.08rem 0.4rem', borderRadius: '0.3rem', background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                                CCLI #{ccli}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                            {entry.source === 'Single Song' ? 'Single Song' : `Setlist: ${entry.source}`}
                            {copy ? ` • ${copy}` : ''}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', fontSize: '0.72rem', color: 'var(--muted)', flexShrink: 0 }}>
                          <div>{new Date(entry.timestamp).toLocaleDateString()}</div>
                          <div>{new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : settingsTab === 'general' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)' }}>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>App Theme</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Blue/White Light or Black/Amber Dark</div>
              </div>
              <div className="liquid-pill" style={{ display: 'flex', padding: '0.2rem', borderRadius: '0.65rem' }}>
                <button type="button" onClick={() => setTheme('light')} style={{ padding: '0.35rem 0.7rem', borderRadius: '0.45rem', fontSize: '0.8rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.35rem', background: theme === 'light' ? 'var(--surface-solid)' : 'transparent', color: theme === 'light' ? 'var(--ink)' : 'var(--muted)' }}>
                  <Sun size={13} /> Light
                </button>
                <button type="button" onClick={() => setTheme('dark')} style={{ padding: '0.35rem 0.7rem', borderRadius: '0.45rem', fontSize: '0.8rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.35rem', background: theme === 'dark' ? 'var(--surface-solid)' : 'transparent', color: theme === 'dark' ? 'var(--ink)' : 'var(--muted)' }}>
                  <Moon size={13} /> Dark
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)' }}>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Record Projection History</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Turn off during rehearsals so practice runs aren't logged</div>
              </div>
              <button
                type="button"
                onClick={() => setRecordHistory(!recordHistory)}
                style={{
                  padding: '0.4rem 0.85rem', borderRadius: '0.6rem', fontSize: '0.8rem', fontWeight: 600,
                  background: recordHistory ? '#16A34A' : 'var(--surface-subtle)',
                  color: recordHistory ? '#FFFFFF' : 'var(--muted)'
                }}
              >
                {recordHistory ? 'Recording On' : 'Paused (Practice)'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)' }}>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Max Lines Per Slide</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Auto-splits long verses so text fits cleanly</div>
              </div>
              <div className="liquid-pill" style={{ display: 'flex', padding: '0.2rem', borderRadius: '0.65rem' }}>
                {[2, 4, 6].map((num) => (
                  <button key={num} type="button" onClick={() => setMaxLinesPerSlide(num)} style={{ padding: '0.35rem 0.75rem', borderRadius: '0.45rem', fontSize: '0.8rem', fontWeight: 600, background: maxLinesPerSlide === num ? 'var(--surface-solid)' : 'transparent', color: maxLinesPerSlide === num ? 'var(--ink)' : 'var(--muted)' }}>
                    {num} lines
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)' }}>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Song Title Intro Slide</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Show title and artist slide before lyrics begin</div>
              </div>
              <button type="button" onClick={() => setShowTitleSlides(!showTitleSlides)} style={{ padding: '0.4rem 0.85rem', borderRadius: '0.6rem', fontSize: '0.8rem', fontWeight: 600, background: showTitleSlides ? 'var(--accent)' : 'var(--surface-subtle)', color: showTitleSlides ? 'var(--accent-text)' : 'var(--muted)' }}>
                {showTitleSlides ? 'Enabled' : 'Off'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)' }}>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Fade Between Songs and Slides</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Smooth cross-fade transition during projection</div>
              </div>
              <button type="button" onClick={() => setFadeEnabled(!fadeEnabled)} style={{ padding: '0.4rem 0.85rem', borderRadius: '0.6rem', fontSize: '0.8rem', fontWeight: 600, background: fadeEnabled ? 'var(--accent)' : 'var(--surface-subtle)', color: fadeEnabled ? 'var(--accent-text)' : 'var(--muted)' }}>
                {fadeEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div style={{ padding: '0.85rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>On-Screen CCLI Copyright Footer</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Show song copyright & CCLI numbers at bottom of slides</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCcliFooter(!showCcliFooter)}
                  style={{
                    padding: '0.4rem 0.85rem', borderRadius: '0.6rem', fontSize: '0.8rem', fontWeight: 600,
                    background: showCcliFooter ? 'var(--accent)' : 'var(--surface-subtle)',
                    color: showCcliFooter ? 'var(--accent-text)' : 'var(--muted)'
                  }}
                >
                  {showCcliFooter ? 'Enabled' : 'Off'}
                </button>
              </div>

              {showCcliFooter && (
                <input
                  type="text"
                  placeholder="Your Church CCLI License # (optional, e.g. 123456)"
                  value={churchCcliLicense || ''}
                  onChange={(e) => setChurchCcliLicense(e.target.value)}
                  style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                />
              )}
            </div>
          </div>
        ) : (
       <div>
         <div
           className={!hasMediaBackground ? selectedBg.className : ''}
           style={{
             position: 'relative', height: '140px', borderRadius: '0.95rem', overflow: 'hidden',
             display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center',
             border: '1px solid var(--border-outer)', marginBottom: '1.25rem',
             backgroundColor: hasMediaBackground ? '#020617' : (selectedBg.bgColor || '#020617'),
             color: hasMediaBackground ? '#FFFFFF' : (selectedBg.isLight ? '#0F172A' : '#FFFFFF')
           }}
         >
              {hasValidCustomMedia && (
                <MediaBg url={customMediaUrl} uploadedKind={uploadedMediaKind} overlayDarkness={overlayDarkness} onImageError={() => setCustomMediaFailed(true)} />
              )}
              {!hasValidCustomMedia && selectedBg.type === 'video' && (
                <MotionCanvas mode={selectedBg.id} />
              )}
              <span className={slideFont.className} style={{ position: 'relative', zIndex: 10, fontWeight: 600, fontSize: fontSize === 'large' ? '1.2rem' : '1rem', textShadow: hasMediaBackground ? '0 2px 12px rgba(0,0,0,0.6)' : 'none' }}>
                Amazing grace, how sweet the sound
              </span>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.5rem' }}>
              <Film size={14} /> Default Motion Scene and Textured Background
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {presets.map((bg: any) => {
                const isSelected = !hasValidCustomMedia && selectedBg.id === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => { setSelectedBg(bg); setCustomMediaUrl(''); setUploadedMediaKind(''); setUploadedFileName(''); setCustomMediaFailed(false); }}
                    style={{
                      padding: '0.55rem 0.75rem', borderRadius: '0.75rem',
                      border: isSelected ? '1.5px solid var(--accent)' : '1px solid var(--border-outer)',
                      background: isSelected ? 'var(--accent-soft)' : 'var(--surface-solid)',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 500
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      {bg.type === 'video' ? <Film size={13} color="var(--accent)" /> : <span className={bg.className} style={{ width: '13px', height: '13px', borderRadius: '999px', border: '1px solid rgba(128,128,128,0.3)', display: 'inline-block' }} />}
                      {bg.name}
                    </span>
                    {isSelected && <Check size={14} color="var(--accent)" />}
                  </button>
                );
              })}
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)' }}>
                  Custom Background (Upload File or Paste Link)
                </label>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/ogg"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      padding: '0.35rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.78rem', fontWeight: 600,
                      background: 'var(--accent-soft)', color: 'var(--accent)',
                      display: 'flex', alignItems: 'center', gap: '0.35rem'
                    }}
                  >
                    <Upload size={13} /> {uploadedFileName ? `Uploaded: ${uploadedFileName.slice(0, 18)}` : 'Upload Image / Video'}
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={customMediaUrl.startsWith('blob:') || customMediaUrl.startsWith('data:') ? (uploadedFileName || 'Local Uploaded File') : customMediaUrl}
                onChange={(e) => { setUploadedMediaKind(''); setUploadedFileName(''); setCustomMediaUrl(e.target.value); setCustomMediaFailed(false); }}
                placeholder="Or paste YouTube, Vimeo, Google Drive, .mp4, or image link..."
              />
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.5rem' }}>
                <Type size={14} /> Slideshow Font Style ({fonts.length} Fonts)
              </label>
              <div style={{ maxHeight: '175px', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.45rem', paddingRight: '0.2rem' }}>
                {fonts.map((f: any) => {
                  const isSelected = slideFont.id === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSlideFont(f)}
                      className={f.className}
                      style={{
                        padding: '0.5rem 0.7rem', borderRadius: '0.7rem',
                        border: isSelected ? '1.5px solid var(--accent)' : '1px solid var(--border-outer)',
                        background: isSelected ? 'var(--accent-soft)' : 'var(--surface-solid)',
                        fontSize: '0.82rem', fontWeight: 600, textAlign: 'left',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                      }}
                    >
                      <span>{f.name.split(' (')[0]}</span>
                      {isSelected && <Check size={14} color="var(--accent)" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)' }}>Lyric Text Size</span>
              <div className="liquid-pill" style={{ display: 'flex', padding: '0.2rem', borderRadius: '0.65rem' }}>
                {(['normal', 'large'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    style={{
                      padding: '0.3rem 0.75rem', borderRadius: '0.45rem', fontSize: '0.8rem', fontWeight: 500, textTransform: 'capitalize',
                      background: fontSize === sz ? 'var(--surface-solid)' : 'transparent',
                      color: fontSize === sz ? 'var(--ink)' : 'var(--muted)'
                    }}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          style={{ width: '100%', padding: '0.7rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.875rem' }}
        >
          Done
        </button>
      </div>
    </div>
  );
}

export function SongModal({ title, song, setSong, onSubmit, onClose, submitLabel, maxLinesPerSlide = 4 }: any) {
  const [fetching, setFetching] = useState(false);
  const [fetchMsg, setFetchMsg] = useState('');

  if (!song) return null;

  const slideCount = song.lyrics
    ? formatLyricsForSlides(song.lyrics, maxLinesPerSlide).split(/\n\s*\n/).filter(Boolean).length
    : 0;

  async function handleAutoFill() {
    if (!song.title?.trim()) {
      setFetchMsg('Enter a song title first.');
      return;
    }
    setFetching(true);
    setFetchMsg('');

    try {
      const result = await lookupSongMetadataAndLyrics(song.title, song.artist);

      if (result.lyrics) {
        const formatted = formatLyricsForSlides(result.lyrics, maxLinesPerSlide);
        setSong({
          ...song,
          title: result.title || song.title,
          artist: result.artist || song.artist || '',
          ccliNumber: song.ccliNumber || result.ccliNumber || '',
          copyright: song.copyright || result.copyright || '',
          lyrics: formatted,
        });
        const ccliNote = result.ccliNumber ? ` • CCLI #${result.ccliNumber}` : '';
        setFetchMsg(`Loaded "${result.title}"${ccliNote}`);
      } else if (song.artist?.trim()) {
        const artistEnc = encodeURIComponent(song.artist.trim());
        const titleEnc = encodeURIComponent(song.title.trim());
        const fallbackRes = await fetch(`https://lyrics.ovh{artistEnc}/${titleEnc}`);
        const fallbackData = await fallbackRes.json();

        if (fallbackData?.lyrics) {
          const formatted = formatLyricsForSlides(fallbackData.lyrics, maxLinesPerSlide);
          setSong({
            ...song,
            ccliNumber: song.ccliNumber || result.ccliNumber || '',
            copyright: song.copyright || result.copyright || '',
            lyrics: formatted,
          });
          setFetchMsg('Lyrics found and split into slides!');
        } else {
          setFetchMsg('No exact match found—check spelling or add artist.');
        }
      } else {
        setFetchMsg('No match found—try adding the artist name.');
      }
    } catch {
      setFetchMsg('Could not reach lyrics service—try again.');
    } finally {
      setFetching(false);
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="liquid-modal" style={{ borderRadius: '1.35rem', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h2 className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ color: 'var(--muted)' }}><X size={20} /></button>
        </div>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <input required placeholder="Song Title (e.g. Goodness of God)" value={song.title || ''} onChange={(e) => setSong({ ...song, title: e.target.value })} />

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.65rem' }}>
            <input placeholder="Artist (e.g. Bethel Music)" value={song.artist || ''} onChange={(e) => setSong({ ...song, artist: e.target.value })} />
            <input placeholder="Key (e.g. G)" value={song.key || ''} onChange={(e) => setSong({ ...song, key: e.target.value })} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '0.65rem' }}>
            <input
              placeholder="CCLI # (optional, e.g. 7117726)"
              value={song.ccliNumber || ''}
              onChange={(e) => setSong({ ...song, ccliNumber: e.target.value })}
            />
            <input
              placeholder="Copyright Tag (optional)"
              value={song.copyright || ''}
              onChange={(e) => setSong({ ...song, copyright: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.45rem' }}>
              <button
                type="button"
                onClick={handleAutoFill}
                disabled={fetching}
                style={{
                  padding: '0.48rem 0.65rem', borderRadius: '0.65rem',
                  background: 'var(--accent-soft)', color: 'var(--accent)',
                  fontSize: '0.76rem', fontWeight: 600, whiteSpace: 'nowrap',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem'
                }}
              >
                <Sparkles size={13} style={{ flexShrink: 0 }} /> {fetching ? 'Searching...' : 'Auto-Fill'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!song.lyrics?.trim()) return;
                  setSong({ ...song, lyrics: formatLyricsForSlides(song.lyrics, maxLinesPerSlide) });
                  setFetchMsg(`Reorganized into ${maxLinesPerSlide}-line slides!`);
                }}
                style={{
                  padding: '0.48rem 0.65rem', borderRadius: '0.65rem',
                  border: '1px solid var(--border-outer)', background: 'var(--surface-solid)',
                  color: 'var(--ink)', fontSize: '0.76rem', fontWeight: 500, whiteSpace: 'nowrap',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem'
                }}
              >
                <Scissors size={13} style={{ flexShrink: 0 }} /> Split ({slideCount})
              </button>

              <label
                style={{
                  padding: '0.48rem 0.65rem', borderRadius: '0.65rem',
                  border: '1px solid var(--border-outer)', background: 'var(--surface-solid)',
                  color: 'var(--ink)', fontSize: '0.76rem', fontWeight: 500, whiteSpace: 'nowrap',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem'
                }}
              >
                <Upload size={13} style={{ flexShrink: 0 }} /> Import .cho
                <input
                  type="file"
                  accept=".cho,.chordpro,.txt"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const raw = await f.text();
                    const parsed = parseChordProFileText(raw);
                    setSong({
                      ...song,
                      title: parsed.title || song.title || f.name.replace(/\.[^.]+$/, ''),
                      artist: parsed.artist || song.artist || '',
                      key: parsed.key || song.key || '',
                      ccliNumber: parsed.ccliNumber || song.ccliNumber || '',
                      copyright: parsed.copyright || song.copyright || '',
                      lyrics: formatLyricsForSlides(parsed.lyrics, maxLinesPerSlide),
                    });
                    setFetchMsg(`Imported .cho lyrics${parsed.key ? ` (Key: ${parsed.key})` : ''}!`);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {fetchMsg && (
              <div style={{ fontSize: '0.75rem', textAlign: 'center', color: fetchMsg.startsWith('Loaded') || fetchMsg.startsWith('Lyrics') || fetchMsg.startsWith('Reorganized') || fetchMsg.startsWith('Imported') ? '#16A34A' : 'var(--muted)' }}>
                {fetchMsg}
              </div>
            )}
          </div>

          <textarea
            rows={7}
            required
            placeholder="Click Auto-Fill above or paste lyrics here (use [Verse 1], [Chorus], [Bridge] for jump pills)..."
            value={song.lyrics || ''}
            onChange={(e) => setSong({ ...song, lyrics: e.target.value })}
          />

          <button type="submit" style={{ width: '100%', padding: '0.7rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.875rem' }}>
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}

const CUSTOM_SLIDE_TEMPLATES = [
  { label: 'Countdown (5m)', heading: 'Service Begins In', body: '', isCountdown: true, durationSeconds: 300 },
  { label: 'Communion', heading: 'Communion', body: 'This is My body, broken for you.\nDo this in remembrance of Me.\n\n1 Corinthians 11:24' },
  { label: 'Welcome', heading: 'Welcome Home', body: 'We are so glad you are worshipping with us today!' },
  { label: 'Offering', heading: 'Tithes and Offering', body: 'Thank you for your generosity and faithfulness.' },
];

export function SetlistModal({
  modalTitle, isOpen, onClose, setlistTitle, setSetlistTitle,
  songs, items, setItems, onSubmit, submitLabel, presets = []
}: any) {
  const [songFilter, setSongFilter] = useState('');
  const [bibleRef, setBibleRef] = useState('');
  const [bibleTrans, setBibleTrans] = useState<'web' | 'kjv' | 'asv' | 'bbe'>('web');
  const [bibleLoading, setBibleLoading] = useState(false);
  const [bibleStatus, setBibleStatus] = useState('');
  const [sermonTitle, setSermonTitle] = useState('');
  const [sermonNotes, setSermonNotes] = useState('');
  const [sermonBgId, setSermonBgId] = useState('cathedral-beams');
  const [sermonStatus, setSermonStatus] = useState('');

  const safeItems = Array.isArray(items) ? items : [];
  if (!isOpen) return null;

  async function handleAddBiblePassage() {
    if (!bibleRef.trim()) {
      setBibleStatus('Type a verse first (e.g. John 3:16-17)');
      return;
    }
    setBibleLoading(true);
    setBibleStatus('');
    try {
      const { referenceLabel, slides } = await fetchBibleSlides(bibleRef, bibleTrans, 380);
      setItems([...safeItems, ...slides]);
      setBibleRef('');
      setBibleStatus(`Added ${slides.length} slide${slides.length === 1 ? '' : 's'} for ${referenceLabel}`);
    } catch (err: any) {
      setBibleStatus(err?.message || 'Could not load Bible verse.');
    } finally {
      setBibleLoading(false);
    }
  }
    function handleAddPreachSlides() {
    const raw = sermonNotes.trim();
    if (!raw && !sermonTitle.trim()) {
      setSermonStatus('Enter a sermon title or paste sermon points first.');
      return;
    }

    const generated: any[] = [];
    if (sermonTitle.trim()) {
      generated.push({
        type: 'custom',
        heading: sermonTitle.trim(),
        body: 'Message Notes',
        position: 'center',
        bgId: sermonBgId,
        customBgUrl: '',
      });
    }

    if (raw) {
      // Split by blank lines first; if single block with numbered/bulleted lines, split each line
      let chunks = raw
        .split(/\n\s*\n/)
        .map((c) => c.trim())
        .filter(Boolean);

      if (chunks.length === 1 && chunks[0].split('\n').length > 2) {
        chunks = chunks[0]
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
      }

      chunks.forEach((chunk) => {
        generated.push({
          type: 'custom',
          heading: sermonTitle.trim() || 'Sermon Point',
          body: chunk,
          position: 'center',
          bgId: sermonBgId,
          customBgUrl: '',
        });
      });
    }

    setItems([...safeItems, ...generated]);
    setSermonNotes('');
    setSermonStatus(`Added ${generated.length} preach slide${generated.length === 1 ? '' : 's'}!`);
  }

 const isSongSelected = (songId: any) =>
    safeItems.some((entry: any) => entry === songId || (entry && typeof entry === 'object' && entry.type === 'song' && entry.id === songId));

  const getSongEntry = (songId: any) =>
    safeItems.find((entry: any) => entry && typeof entry === 'object' && entry.type === 'song' && entry.id === songId);

  const toggleSong = (songId: any) => {
    if (isSongSelected(songId)) {
      setItems(safeItems.filter((entry: any) => !(entry === songId || (entry && typeof entry === 'object' && entry.type === 'song' && entry.id === songId))));
    } else {
      setItems([...safeItems, { type: 'song', id: songId, bgId: '', customBgUrl: '' }]);
    }
  };

  const updateSongEntry = (songId: any, patch: Record<string, any>) => {
    setItems(safeItems.map((entry: any) => {
      if (entry === songId) return { type: 'song', id: songId, bgId: '', customBgUrl: '', ...patch };
      if (entry && typeof entry === 'object' && entry.type === 'song' && entry.id === songId) {
        return { ...entry, ...patch };
      }
      return entry;
    }));
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= safeItems.length) return;
    const copy = [...safeItems];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setItems(copy);
  };

  const matchingSongs = songs.filter((s: any) =>
    (s.title || '').toLowerCase().includes(songFilter.toLowerCase()) ||
    (s.artist || '').toLowerCase().includes(songFilter.toLowerCase())
  );

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="liquid-modal" style={{ borderRadius: '1.35rem', maxWidth: '610px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h2 className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>{modalTitle}</h2>
          <button onClick={onClose} style={{ color: 'var(--muted)' }}><X size={20} /></button>
        </div>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <input required placeholder="Service Name (e.g. Sunday Morning)" value={setlistTitle} onChange={(e) => setSetlistTitle(e.target.value)} />

          <div style={{ padding: '0.8rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <BookOpen size={14} color="var(--accent)" /> Bible Scripture Slide Generator
              </label>
              {bibleStatus && (
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: bibleStatus.startsWith('Added') ? '#16A34A' : '#EF4444' }}>
                  {bibleStatus}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '0.45rem' }}>
              <input
                type="text"
                placeholder="e.g. Psalm 23 or John 3:16-17"
                value={bibleRef}
                onChange={(e) => setBibleRef(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBiblePassage();
                  }
                }}
                style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem' }}
              />
              <select
                value={bibleTrans}
                onChange={(e) => setBibleTrans(e.target.value as any)}
                style={{ width: 'auto', padding: '0.45rem 0.6rem', fontSize: '0.8rem' }}
              >
                <option value="web">WEB</option>
                <option value="kjv">KJV</option>
                <option value="asv">ASV</option>
                <option value="bbe">BBE</option>
              </select>
              <button
                type="button"
                onClick={handleAddBiblePassage}
                disabled={bibleLoading}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: '0.75rem',
                  background: 'var(--accent)', color: 'var(--accent-text)',
                  fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap'
                }}
              >
                {bibleLoading ? 'Fetching...' : '+ Add Verse'}
              </button>
            </div>
          </div>
          <div style={{ padding: '0.8rem', borderRadius: '0.85rem', border: '1px solid var(--border-outer)', background: 'var(--surface-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Type size={14} color="var(--accent)" /> Preach / Sermon Slide Builder
              </label>
              {sermonStatus && (
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: sermonStatus.startsWith('Added') ? '#16A34A' : '#EF4444' }}>
                  {sermonStatus}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '0.45rem' }}>
              <input
                type="text"
                placeholder="Sermon Title (e.g. Walking in Faith)"
                value={sermonTitle}
                onChange={(e) => setSermonTitle(e.target.value)}
                style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem' }}
              />
              <select
                value={sermonBgId}
                onChange={(e) => setSermonBgId(e.target.value)}
                style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem' }}
              >
                <option value="">Default Theme</option>
                {presets.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              placeholder={'Paste preach points (leave a blank line between slides):\n\n1. Faith steps out before seeing the full path\n\n2. God meets us in the middle of the storm'}
              value={sermonNotes}
              onChange={(e) => setSermonNotes(e.target.value)}
              style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', lineHeight: 1.4 }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={handleAddPreachSlides}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '0.75rem',
                  background: 'var(--accent)',
                  color: 'var(--accent-text)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                + Add Preach Slides
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.4rem' }}>
              Songs, Backgrounds & Backing Tracks
            </label>

            <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
              <Search size={14} color="var(--muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search songs to add..."
                value={songFilter}
                onChange={(e) => setSongFilter(e.target.value)}
                style={{ paddingLeft: '2.25rem', paddingTop: '0.5rem', paddingBottom: '0.5rem', fontSize: '0.825rem' }}
              />
            </div>

            <div style={{ maxHeight: '190px', overflowY: 'auto', border: '1px solid var(--border-outer)', borderRadius: '0.8rem', background: 'var(--surface-solid)' }}>
              {matchingSongs.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--muted)' }}>No matching songs found.</div>
              ) : (
                matchingSongs.map((song: any) => {
                  const checked = isSongSelected(song.id);
                  const entry = getSongEntry(song.id);
                  return (
                    <div key={song.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', padding: '0.55rem 0.85rem', borderBottom: '1px solid var(--border-outer)', flexWrap: 'wrap' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.85rem', flex: 1 }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          style={{ width: 'auto' }}
                          onChange={() => toggleSong(song.id)}
                        />
                        <span style={{ fontWeight: 500 }}>{song.title}</span>
                      </label>

                      {checked && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <label
                            title="Attach audio / pad to play when this song starts"
                            style={{
                              padding: '0.28rem 0.5rem',
                              borderRadius: '0.45rem',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: entry?.audioName ? 'rgba(22,163,74,0.14)' : 'var(--accent-soft)',
                              color: entry?.audioName ? '#16A34A' : 'var(--accent)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                          >
                            <Music size={12} />
                            {entry?.audioName ? entry.audioName.slice(0, 10) : 'Audio'}
                            <input
                              type="file"
                              accept="audio/*"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                updateSongEntry(song.id, {
                                  audioUrl: URL.createObjectURL(file),
                                  audioName: file.name,
                                });
                              }}
                            />
                          </label>

                          <label
                            title="Upload custom image or video background for this song"
                            style={{
                              padding: '0.28rem 0.5rem',
                              borderRadius: '0.45rem',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: entry?.customBgUrl ? 'rgba(139,92,246,0.16)' : 'var(--surface-subtle)',
                              border: entry?.customBgUrl ? '1px solid rgba(139,92,246,0.4)' : '1px solid var(--border-outer)',
                              color: entry?.customBgUrl ? '#7C3AED' : 'var(--ink)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                          >
                            <Film size={12} />
                            {entry?.customBgUrl ? 'Custom Bg' : 'Media'}
                            <input
                              type="file"
                              accept="image/*,video/mp4,video/webm,video/ogg"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                updateSongEntry(song.id, {
                                  customBgUrl: URL.createObjectURL(file),
                                  bgId: '',
                                });
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {entry?.customBgUrl && (
                            <button
                              type="button"
                              title="Remove custom media"
                              onClick={() => updateSongEntry(song.id, { customBgUrl: '' })}
                              style={{ fontSize: '0.75rem', color: '#EF4444', fontWeight: 700, padding: '0 0.2rem' }}
                            >
                              ×
                            </button>
                          )}

                          <select
                            value={entry?.bgId || ''}
                            onChange={(e) => updateSongEntry(song.id, { bgId: e.target.value, customBgUrl: '' })}
                            style={{ width: 'auto', padding: '0.3rem 0.55rem', fontSize: '0.75rem', borderRadius: '0.5rem' }}
                          >
                            <option value="">Default Theme</option>
                            {presets.map((p: any) => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', flexWrap: 'wrap', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)' }}>Custom Slides (Canva Designer), Bible & Countdown</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                {CUSTOM_SLIDE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setItems([...safeItems, { type: 'custom', ...tpl, position: 'center', bgId: '', customBgUrl: '' }])}
                    style={{ fontSize: '0.72rem', fontWeight: 600, padding: '0.25rem 0.55rem', borderRadius: '0.45rem', background: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    + {tpl.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setItems([...safeItems, { type: 'custom', heading: '', body: '', position: 'center', bgId: '', customBgUrl: '' }])}
                  style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink)', padding: '0.25rem 0.55rem', borderRadius: '0.45rem', border: '1px solid var(--border-outer)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                >
                  <Plus size={12} /> Blank Slide
                </button>
              </div>
            </div>

            {safeItems.map((entry: any, idx: number) => {
              if (!entry || typeof entry !== 'object' || entry.type !== 'custom') return null;
              return (
                <div key={idx} style={{ padding: '0.75rem', borderRadius: '0.8rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', marginBottom: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)' }}>
                      #{idx + 1} {entry.isCountdown ? 'Countdown Slide' : (entry.heading || 'Custom Slide')}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <label
                        title="Upload custom image or video background for this slide"
                        style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '0.45rem',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: entry.customBgUrl ? 'rgba(139,92,246,0.16)' : 'var(--surface-subtle)',
                          border: entry.customBgUrl ? '1px solid rgba(139,92,246,0.4)' : '1px solid var(--border-outer)',
                          color: entry.customBgUrl ? '#7C3AED' : 'var(--ink)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        <Film size={11} /> {entry.customBgUrl ? 'Custom Bg' : 'Upload Bg'}
                        <input
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/ogg"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const copy = [...safeItems];
                            copy[idx] = { ...copy[idx], customBgUrl: URL.createObjectURL(file), bgId: '' };
                            setItems(copy);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {entry.customBgUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...safeItems];
                            copy[idx] = { ...copy[idx], customBgUrl: '' };
                            setItems(copy);
                          }}
                          style={{ fontSize: '0.72rem', color: '#EF4444', fontWeight: 700 }}
                        >
                          ×
                        </button>
                      )}

                      <select
                        value={entry.bgId || ''}
                        onChange={(e) => {
                          const copy = [...safeItems];
                          copy[idx] = { ...copy[idx], bgId: e.target.value, customBgUrl: '' };
                          setItems(copy);
                        }}
                        style={{ width: 'auto', padding: '0.25rem 0.45rem', fontSize: '0.72rem', borderRadius: '0.45rem' }}
                      >
                        {(entry.originalBgUrl || entry.originalBgColor) && (
                          <option value="pptx-original">Original PPTX Background</option>
                        )}
                        <option value="">Default Theme</option>
                        {presets.map((p: any) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>

                      <button type="button" onClick={() => moveItem(idx, -1)} disabled={idx === 0} style={{ padding: '0.2rem', opacity: idx === 0 ? 0.3 : 1 }}>Up</button>
                      <button type="button" onClick={() => moveItem(idx, 1)} disabled={idx === safeItems.length - 1} style={{ padding: '0.2rem', opacity: idx === safeItems.length - 1 ? 0.3 : 1 }}>Down</button>
                      <button type="button" onClick={() => setItems(safeItems.filter((_: any, i: number) => i !== idx))} style={{ color: '#EF4444' }}>
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  {entry.isCountdown ? (
                    <>
                      <input
                        placeholder="Countdown Label (e.g. Service Begins In)"
                        value={entry.heading || ''}
                        onChange={(e) => {
                          const copy = [...safeItems];
                          copy[idx] = { ...copy[idx], heading: e.target.value };
                          setItems(copy);
                        }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Duration (minutes):</span>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={Math.round((entry.durationSeconds || 300) / 60)}
                          onChange={(e) => {
                            const mins = Math.max(1, Number(e.target.value) || 5);
                            const copy = [...safeItems];
                            copy[idx] = { ...copy[idx], durationSeconds: mins * 60 };
                            setItems(copy);
                          }}
                          style={{ width: '80px', padding: '0.35rem 0.55rem' }}
                        />
                      </div>
                    </>
                  ) : (
                    <CustomSlideEditor
                      entry={entry}
                      onChange={(updatedEntry) => {
                        const copy = [...safeItems];
                        copy[idx] = updatedEntry;
                        setItems(copy);
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <button type="submit" style={{ width: '100%', padding: '0.7rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.875rem' }}>
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
