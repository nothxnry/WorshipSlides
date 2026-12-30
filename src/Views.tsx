import React, { useRef } from 'react';
import { Play, Plus, Search, MoreVertical, Edit2, Trash2, Upload, Download } from 'lucide-react';
import { formatLyricsForSlides } from './AppModals';

export function SetlistsView({
  setlists, songs, selectedBg, hasValidCustomMedia, maxLinesPerSlide = 4,
  onNewSetlist, onPresentSetlist, openMenuSetlistId, setOpenMenuSetlistId,
  setOpenMenuSongId, onEditSetlist, onDeleteSetlist, presets = [], onChangeSetlistItemBg,
  onImportPptxToSetlist, onExportSetlistPptx
}: any) {
  const pptxInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.6rem', fontWeight: 700 }}>Service Setlists</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '0.2rem' }}>Select a service lineup or import a PowerPoint deck</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            ref={pptxInputRef}
            type="file"
            accept=".pptx"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onImportPptxToSetlist) onImportPptxToSetlist(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => pptxInputRef.current?.click()}
            className="liquid-pill"
            style={{ padding: '0.55rem 0.9rem', borderRadius: '0.8rem', fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Upload size={14} /> Import .pptx
          </button>

          <button
            onClick={onNewSetlist}
            style={{ padding: '0.55rem 1rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Plus size={15} /> New Setlist
          </button>
        </div>
      </div>

      {setlists.length === 0 ? (
        <div className="liquid-glass" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', borderRadius: '1.25rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--ink)' }}>No setlists yet</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '0.3rem' }}>Create a setlist or click Import .pptx to load an existing PowerPoint presentation.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {setlists.map((item: any) => {
            const entries = item.song_ids || [];
            const itemNames = entries.map((entry: any) => {
              if (entry && typeof entry === 'object' && entry.type === 'custom') {
                return entry.heading || 'Custom Slide';
              }
              const sId = entry && typeof entry === 'object' ? entry.id : entry;
              return songs.find((s: any) => s.id === sId)?.title;
            }).filter(Boolean);

            const totalSlides = entries.reduce((acc: number, entry: any) => {
              if (entry && typeof entry === 'object' && entry.type === 'custom') return acc + 1;
              const sId = entry && typeof entry === 'object' ? entry.id : entry;
              const found = songs.find((s: any) => s.id === sId);
              if (!found) return acc;
              const stanzaCount = formatLyricsForSlides(found.lyrics || '', maxLinesPerSlide).split('\n\n').filter(Boolean).length;
              return acc + 1 + stanzaCount;
            }, 0);

            const isMenuOpen = openMenuSetlistId === item.id;

            return (
              <div
                key={item.id}
                className="liquid-glass"
                style={{
                  position: 'relative', zIndex: isMenuOpen ? 30 : 1,
                  padding: '1.15rem 1.25rem', borderRadius: '1.1rem',
                  display: 'flex', flexDirection: 'column', gap: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <h2 style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--ink)' }}>{item.title}</h2>
                      <span className="liquid-pill" style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--muted)', padding: '0.15rem 0.5rem', borderRadius: '0.45rem' }}>
                        {entries.length} {entries.length === 1 ? 'item' : 'items'} • {totalSlides} slides
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.3rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {itemNames.length > 0 ? itemNames.join('  •  ') : 'No items added yet'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                    <button
                      onClick={() => onPresentSetlist(item)}
                      style={{ padding: '0.5rem 0.95rem', borderRadius: '0.75rem', background: 'var(--accent)', color: 'var(--accent-text)', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' }}
                    >
                      <Play size={13} fill="currentColor" /> Present
                    </button>

                    <div style={{ position: 'relative' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuSongId(null);
                          setOpenMenuSetlistId(isMenuOpen ? null : item.id);
                        }}
                        style={{ padding: '0.45rem', borderRadius: '0.65rem', color: 'var(--muted)', display: 'flex' }}
                      >
                        <MoreVertical size={17} />
                      </button>

                      {isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="liquid-modal"
                          style={{ position: 'absolute', right: 0, top: '2.3rem', zIndex: 40, width: '175px', borderRadius: '0.85rem', padding: '0.35rem' }}
                        >
                          <button
                            onClick={() => { setOpenMenuSetlistId(null); onEditSetlist(item); }}
                            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.825rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                          >
                            <Edit2 size={14} /> Rename / Edit
                          </button>
                          {onExportSetlistPptx && (
                            <button
                              onClick={() => { setOpenMenuSetlistId(null); onExportSetlistPptx(item); }}
                              style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.825rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                            >
                              <Download size={14} /> Export .pptx
                            </button>
                          )}
                          <button
                            onClick={() => { setOpenMenuSetlistId(null); onDeleteSetlist(item.id); }}
                            style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.825rem', fontWeight: 500, color: '#EF4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {entries.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', paddingTop: '0.55rem', borderTop: '1px solid var(--border-outer)' }}>
                    {entries.map((entry: any, idx: number) => {
                      const isCustom = entry && typeof entry === 'object' && entry.type === 'custom';
                      const sId = entry && typeof entry === 'object' ? entry.id : entry;
                      const label = isCustom
                        ? (entry.heading || `Slide ${idx + 1}`)
                        : (songs.find((s: any) => s.id === sId)?.title || `Song ${idx + 1}`);
                      const currentBgId = entry && typeof entry === 'object' ? (entry.bgId || '') : '';
                      const hasOriginalPptxBg = Boolean(entry?.originalBgUrl || entry?.originalBgColor);

                      return (
                        <div
                          key={idx}
                          className="liquid-pill"
                          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', padding: '0.28rem 0.55rem', borderRadius: '0.55rem', fontSize: '0.75rem', maxWidth: '100%' }}
                        >
                          <span style={{ fontWeight: 500, color: 'var(--ink)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {label}
                          </span>
                          <select
                            value={currentBgId}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => onChangeSetlistItemBg(item, idx, e.target.value)}
                            style={{ width: 'auto', padding: '0.18rem 0.4rem', fontSize: '0.72rem', borderRadius: '0.4rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', color: 'var(--ink)' }}
                          >
                            {hasOriginalPptxBg && (
                              <option value="pptx-original">Original PPTX Background</option>
                            )}
                            <option value="">Theme: {hasValidCustomMedia ? 'Custom' : selectedBg.name}</option>
                            {presets.map((p: any) => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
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
  filteredSongs, searchQuery, setSearchQuery, maxLinesPerSlide = 4,
  onNewSong, onPresentSong, openMenuSongId, setOpenMenuSongId,
  setOpenMenuSetlistId, onEditSong, onDeleteSong,
  presets = [], songBgMap = {}, onChangeSongBg, selectedBg,
  onImportPptxAsSong, onExportSongPptx
}: any) {
  const songPptxRef = useRef<HTMLInputElement | null>(null);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.6rem', fontWeight: 700 }}>Song Library</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '0.2rem' }}>Present any song, import a .pptx, or export as PowerPoint</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            ref={songPptxRef}
            type="file"
            accept=".pptx"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onImportPptxAsSong) onImportPptxAsSong(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => songPptxRef.current?.click()}
            className="liquid-pill"
            style={{ padding: '0.55rem 0.9rem', borderRadius: '0.8rem', fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Upload size={14} /> Import .pptx
          </button>

          <button
            onClick={onNewSong}
            style={{ padding: '0.55rem 1rem', borderRadius: '0.8rem', background: 'var(--accent)', color: 'var(--accent-text)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Plus size={15} /> New Song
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
          style={{ paddingLeft: '2.6rem' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        {filteredSongs.map((song: any) => {
          const slideCount = formatLyricsForSlides(song.lyrics || '', maxLinesPerSlide).split('\n\n').filter(Boolean).length;
          const isMenuOpen = openMenuSongId === song.id;
          const assignedBgId = songBgMap[song.id] || '';

          return (
            <div
              key={song.id}
              className="liquid-glass"
              style={{
                position: 'relative', zIndex: isMenuOpen ? 30 : 1,
                padding: '1rem 1.2rem', borderRadius: '1rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap'
              }}
            >
              <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h3 style={{ fontWeight: 600, fontSize: '0.975rem', color: 'var(--ink)' }}>{song.title}</h3>
                  {song.key && (
                    <span className="liquid-pill" style={{ fontSize: '0.72rem', fontWeight: 600, padding: '0.1rem 0.5rem', borderRadius: '0.4rem', color: 'var(--muted)' }}>
                      Key {song.key}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                  {song.artist || 'Unknown artist'} • {slideCount} {slideCount === 1 ? 'slide' : 'slides'}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                {onChangeSongBg && (
                  <select
                    value={assignedBgId}
                    onChange={(e) => onChangeSongBg(song.id, e.target.value)}
                    style={{ width: 'auto', padding: '0.42rem 0.6rem', fontSize: '0.75rem', borderRadius: '0.65rem', border: '1px solid var(--border-outer)', background: 'var(--surface-solid)', color: 'var(--ink)' }}
                  >
                    <option value="">Default ({selectedBg?.name || 'Theme'})</option>
                    {presets.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}

                <button
                  onClick={() => onPresentSong(song)}
                  className="liquid-pill"
                  style={{ padding: '0.45rem 0.9rem', borderRadius: '0.7rem', color: 'var(--accent)', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' }}
                >
                  <Play size={13} fill="currentColor" /> Present
                </button>

                <div style={{ position: 'relative' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuSetlistId(null);
                      setOpenMenuSongId(isMenuOpen ? null : song.id);
                    }}
                    style={{ padding: '0.45rem', borderRadius: '0.6rem', color: 'var(--muted)', display: 'flex' }}
                  >
                    <MoreVertical size={17} />
                  </button>

                  {isMenuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="liquid-modal"
                      style={{ position: 'absolute', right: 0, top: '2.3rem', zIndex: 40, width: '175px', borderRadius: '0.85rem', padding: '0.35rem' }}
                    >
                      <button
                        onClick={() => { setOpenMenuSongId(null); onEditSong(song); }}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.825rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        <Edit2 size={14} /> Rename / Edit
                      </button>
                      {onExportSongPptx && (
                        <button
                          onClick={() => { setOpenMenuSongId(null); onExportSongPptx(song); }}
                          style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.825rem', fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                          <Download size={14} /> Export .pptx
                        </button>
                      )}
                      <button
                        onClick={() => { setOpenMenuSongId(null); onDeleteSong(song.id); }}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', fontSize: '0.825rem', fontWeight: 500, color: '#EF4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
