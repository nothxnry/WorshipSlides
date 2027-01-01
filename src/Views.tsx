import React, { useRef, useState } from 'react';
import {
  Plus,
  Play,
  MoreVertical,
  Edit2,
  Trash2,
  Search,
  Music,
  ListMusic,
  Upload,
  Download,
  Package,
  ChevronDown,
  Palette,
} from 'lucide-react';
import { formatLyricsForSlides } from './AppModals';
import { getSongLicenses } from './historyHelper';

export function SetlistsView({
  setlists,
  songs,
  selectedBg,
  hasValidCustomMedia,
  maxLinesPerSlide = 4,
  onNewSetlist,
  onPresentSetlist,
  openMenuSetlistId,
  setOpenMenuSetlistId,
  setOpenMenuSongId,
  onEditSetlist,
  onDeleteSetlist,
  presets = [],
  onChangeSetlistItemBg,
  onImportPptxToSetlist,
  onExportSetlistPptx,
  onExportWorshipBundle,
  onImportWorshipBundle,
}: any) {
  const pptxInputRef = useRef<HTMLInputElement | null>(null);
  const worshipInputRef = useRef<HTMLInputElement | null>(null);
  const [importMenuOpen, setImportMenuOpen] = useState(false);

  return (
    <div onClick={() => importMenuOpen && setImportMenuOpen(false)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.65rem', fontWeight: 700 }}>Service Setlists</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Organize songs, Bible passages, countdowns & custom slides</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            ref={pptxInputRef}
            type="file"
            accept=".pptx"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && onImportPptxToSetlist) onImportPptxToSetlist(f);
              e.target.value = '';
            }}
          />
          <input
            ref={worshipInputRef}
            type="file"
            accept=".worship,application/json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && onImportWorshipBundle) onImportWorshipBundle(f);
              e.target.value = '';
            }}
          />

          <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setImportMenuOpen((o) => !o)}
              className="liquid-pill"
              style={{
                padding: '0.62rem 0.95rem',
                borderRadius: '0.8rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Upload size={15} /> Import <ChevronDown size={14} style={{ opacity: 0.7 }} />
            </button>

            {importMenuOpen && (
              <div
                className="liquid-modal"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 0.4rem)',
                  zIndex: 50,
                  minWidth: '220px',
                  borderRadius: '0.9rem',
                  padding: '0.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.15rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setImportMenuOpen(false);
                    worshipInputRef.current?.click();
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '0.6rem',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    textAlign: 'left',
                  }}
                >
                  <Package size={15} /> Offline Bundle (.worship)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setImportMenuOpen(false);
                    pptxInputRef.current?.click();
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '0.6rem',
                    fontSize: '0.82rem',
                    fontWeight: 500,
                    color: 'var(--ink)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    textAlign: 'left',
                  }}
                >
                  <Upload size={15} /> PowerPoint Deck (.pptx)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onNewSetlist}
            style={{ padding: '0.65rem 1.15rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Plus size={16} /> New Setlist
          </button>
        </div>
      </div>

      {setlists.length === 0 ? (
        <div className="liquid-glass" style={{ borderRadius: '1.25rem', padding: '4rem 2rem', textAlign: 'center' }}>
          <ListMusic size={34} color="var(--muted)" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>No setlists yet</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            Create a Sunday service or click Import to load a .worship bundle or PowerPoint (.pptx).
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {setlists.map((item: any) => {
            const entries = item.song_ids || [];
            const isMenuOpen = openMenuSetlistId === item.id;

            return (
              <div
                key={item.id}
                className="liquid-glass"
                style={{
                  position: 'relative',
                  zIndex: isMenuOpen ? 30 : 1,
                  borderRadius: '1.15rem',
                  padding: '1.25rem 1.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div>
                    <h3 className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700 }}>{item.title}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                      {entries.length} {entries.length === 1 ? 'item' : 'items'} • {hasValidCustomMedia ? 'Custom Background' : selectedBg.name}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => onPresentSetlist(item)}
                      style={{ padding: '0.55rem 1.05rem', borderRadius: '0.75rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <Play size={14} fill="currentColor" /> Present
                    </button>

                    <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuSongId(null);
                          setOpenMenuSetlistId(isMenuOpen ? null : item.id);
                        }}
                        className="liquid-pill"
                        style={{ padding: '0.55rem', borderRadius: '0.75rem', color: 'var(--ink)', display: 'flex' }}
                      >
                        <MoreVertical size={16} />
                      </button>

                      {isMenuOpen && (
                        <div
                          className="liquid-modal"
                          style={{
                            position: 'absolute',
                            right: 0,
                            top: 'calc(100% + 0.4rem)',
                            zIndex: 50,
                            minWidth: '215px',
                            borderRadius: '0.9rem',
                            padding: '0.35rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.15rem',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuSetlistId(null);
                              onEditSetlist(item);
                            }}
                            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                          >
                            <Edit2 size={14} /> Rename / Edit Setlist
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuSetlistId(null);
                              onExportWorshipBundle?.(item);
                            }}
                            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 600, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                          >
                            <Package size={14} /> Export .worship Bundle
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuSetlistId(null);
                              onExportSetlistPptx?.(item);
                            }}
                            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                          >
                            <Download size={14} /> Export PowerPoint (.pptx)
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuSetlistId(null);
                              if (window.confirm(`Delete setlist "${item.title}"?`)) {
                                onDeleteSetlist(item.id);
                              }
                            }}
                            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 500, color: '#EF4444', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                          >
                            <Trash2 size={14} /> Delete Setlist
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {entries.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingTop: '0.55rem', borderTop: '1px solid var(--border-outer)' }}>
                    {entries.map((entry: any, idx: number) => {
                      const isCustom = entry && typeof entry === 'object' && entry.type === 'custom';
                      const songId = !isCustom ? (entry && typeof entry === 'object' ? entry.id : entry) : null;
                      const song = songId ? songs.find((s: any) => s.id === songId) : null;
                      const label = isCustom
                        ? (entry.isCountdown ? `Timer: ${entry.heading || 'Countdown'}` : (entry.heading || entry.body?.slice(0, 36) || 'Custom Slide'))
                        : (song?.title || 'Unknown Song');
                      const itemBgId = (entry && typeof entry === 'object' ? entry.bgId : '') || '';
                      const hasCustomTheme = Boolean(itemBgId);

                      return (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.65rem',
                            fontSize: '0.82rem',
                            padding: '0.32rem 0.55rem',
                            borderRadius: '0.55rem',
                            background: 'transparent',
                          }}
                        >
                          <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--ink)' }}>
                            <span style={{ color: 'var(--muted)', marginRight: '0.5rem', fontSize: '0.76rem', fontWeight: 600 }}>{idx + 1}.</span>
                            {label}
                          </span>

                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: '0.18rem 0.45rem',
                              borderRadius: '999px',
                              background: hasCustomTheme ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                              border: hasCustomTheme ? '1px solid rgba(59,130,246,0.35)' : '1px solid transparent',
                              color: hasCustomTheme ? 'var(--accent)' : 'var(--muted)',
                              flexShrink: 0,
                            }}
                          >
                            <Palette size={11} />
                            <select
                              value={itemBgId}
                              onChange={(e) => onChangeSetlistItemBg?.(item, idx, e.target.value)}
                              aria-label="Slide Background Theme"
                              style={{
                                width: 'auto',
                                maxWidth: '125px',
                                padding: 0,
                                border: 'none',
                                background: 'transparent',
                                boxShadow: 'none',
                                fontSize: '0.72rem',
                                fontWeight: hasCustomTheme ? 600 : 500,
                                color: 'inherit',
                                cursor: 'pointer',
                                outline: 'none',
                              }}
                            >
                              {isCustom && (entry.originalBgUrl || entry.originalBgColor) && (
                                <option value="pptx-original">PPTX Original</option>
                              )}
                              <option value="">Default</option>
                              {presets.map((p: any) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function SongsView({
  filteredSongs,
  searchQuery,
  setSearchQuery,
  maxLinesPerSlide = 4,
  onNewSong,
  onPresentSong,
  openMenuSongId,
  setOpenMenuSongId,
  setOpenMenuSetlistId,
  onEditSong,
  onDeleteSong,
  presets = [],
  songBgMap = {},
  onChangeSongBg,
  selectedBg,
  onImportPptxAsSong,
  onExportSongPptx,
}: any) {
  const songPptxRef = useRef<HTMLInputElement | null>(null);
  const licenses = getSongLicenses();

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.65rem', fontWeight: 700 }}>Song Library</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Manage worship lyrics, keys, CCLI tags & per-song themes</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            ref={songPptxRef}
            type="file"
            accept=".pptx"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && onImportPptxAsSong) onImportPptxAsSong(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => songPptxRef.current?.click()}
            className="liquid-pill"
            style={{ padding: '0.6rem 0.95rem', borderRadius: '0.8rem', fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Upload size={15} /> Import .pptx
          </button>

          <button
            type="button"
            onClick={onNewSong}
            style={{ padding: '0.65rem 1.15rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Plus size={16} /> Add Song
          </button>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
        <Search size={16} color="var(--muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          placeholder="Search songs by title or artist..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ paddingLeft: '2.55rem' }}
        />
      </div>

      {filteredSongs.length === 0 ? (
        <div className="liquid-glass" style={{ borderRadius: '1.25rem', padding: '4rem 2rem', textAlign: 'center' }}>
          <Music size={34} color="var(--muted)" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>No songs found</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            {searchQuery ? 'Try a different search term.' : 'Click "Add Song" to build your worship library.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {filteredSongs.map((song: any) => {
            const slideCount = formatLyricsForSlides(song.lyrics || '', maxLinesPerSlide)
              .split('\n\n')
              .filter(Boolean).length;
            const isMenuOpen = openMenuSongId === song.id;
            const meta = licenses[song.id] || licenses[song.title] || {};
            const ccliNum = song.ccli_number || meta.ccliNumber || '';
            const currentBgId = songBgMap[song.id] || song.default_bg_id || '';
            const hasCustomTheme = Boolean(currentBgId);

            return (
              <div
                key={song.id}
                className="liquid-glass"
                style={{
                  position: 'relative',
                  zIndex: isMenuOpen ? 30 : 1,
                  borderRadius: '1.1rem',
                  padding: '1.15rem 1.35rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>{song.title}</h3>
                    {song.key && (
                      <span style={{ padding: '0.12rem 0.5rem', borderRadius: '0.4rem', fontSize: '0.72rem', fontWeight: 700, background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                        Key: {song.key}
                      </span>
                    )}
                    {ccliNum && (
                      <span style={{ padding: '0.12rem 0.5rem', borderRadius: '0.4rem', fontSize: '0.72rem', fontWeight: 600, background: 'var(--surface-subtle)', border: '1px solid var(--border-outer)', color: 'var(--muted)' }}>
                        CCLI #{ccliNum}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                    {song.artist || 'Unknown Artist'} • {slideCount} {slideCount === 1 ? 'slide' : 'slides'}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.32rem 0.6rem',
                      borderRadius: '999px',
                      background: hasCustomTheme ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                      border: hasCustomTheme ? '1px solid rgba(59,130,246,0.35)' : '1px solid transparent',
                      color: hasCustomTheme ? 'var(--accent)' : 'var(--muted)',
                    }}
                  >
                    <Palette size={12} />
                    <select
                      value={currentBgId}
                      onChange={(e) => onChangeSongBg?.(song.id, e.target.value)}
                      title="Default background for this song"
                      style={{
                        width: 'auto',
                        maxWidth: '130px',
                        padding: 0,
                        border: 'none',
                        background: 'transparent',
                        boxShadow: 'none',
                        fontSize: '0.75rem',
                        fontWeight: hasCustomTheme ? 600 : 500,
                        color: 'inherit',
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      <option value="">Default ({selectedBg?.name?.split(' ')[0] || 'Theme'})</option>
                      {presets.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPresentSong(song)}
                    style={{ padding: '0.5rem 0.95rem', borderRadius: '0.75rem', background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 600, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Play size={13} fill="currentColor" /> Present
                  </button>

                  <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuSetlistId(null);
                        setOpenMenuSongId(isMenuOpen ? null : song.id);
                      }}
                      className="liquid-pill"
                      style={{ padding: '0.5rem', borderRadius: '0.75rem', color: 'var(--ink)', display: 'flex' }}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {isMenuOpen && (
                      <div
                        className="liquid-modal"
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: 'calc(100% + 0.4rem)',
                          zIndex: 50,
                          minWidth: '195px',
                          borderRadius: '0.9rem',
                          padding: '0.35rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.15rem',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuSongId(null);
                            onEditSong(song);
                          }}
                          style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                        >
                          <Edit2 size={14} /> Edit Song & Lyrics
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuSongId(null);
                            onExportSongPptx?.(song);
                          }}
                          style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                        >
                          <Download size={14} /> Export PowerPoint (.pptx)
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuSongId(null);
                            if (window.confirm(`Delete song "${song.title}"?`)) {
                              onDeleteSong(song.id);
                            }
                          }}
                          style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.82rem', fontWeight: 500, color: '#EF4444', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left' }}
                        >
                          <Trash2 size={14} /> Delete Song
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
