import React, { useState } from "react";
import {
  Play,
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  Maximize2,
  Search,
  ChevronDown,
  ChevronRight,
  Film,
} from "lucide-react";

export function SetlistsView({
  setlists,
  songs,
  selectedBg,
  hasValidCustomMedia,
  maxLinesPerSlide,
  onNewSetlist,
  onPresentSetlist,
  openMenuSetlistId,
  setOpenMenuSetlistId,
  setOpenMenuSongId,
  onEditSetlist,
  onDeleteSetlist,
  presets = [],
  onChangeSetlistItemBg,
}: any) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.75rem",
        }}
      >
        <div>
          <h1
            className="font-display"
            style={{ fontSize: "1.6rem", fontWeight: 700 }}
          >
            Service Setlists
          </h1>
          <p
            style={{
              fontSize: "0.875rem",
              color: "var(--muted)",
              marginTop: "0.15rem",
            }}
          >
            Click a setlist to view songs & customize each song's background •
            Max{" "}
            <span style={{ color: "var(--ink)", fontWeight: 500 }}>
              {maxLinesPerSlide} lines/slide
            </span>
          </p>
        </div>
        <button
          onClick={onNewSetlist}
          style={{
            padding: "0.65rem 1.15rem",
            borderRadius: "0.8rem",
            background: "var(--accent)",
            color: "var(--accent-text)",
            fontSize: "0.875rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
          }}
        >
          <Plus size={16} /> New Setlist
        </button>
      </div>

      {setlists.length === 0 ? (
        <div
          className="liquid-glass"
          style={{
            borderRadius: "1.25rem",
            padding: "3.5rem 2rem",
            textAlign: "center",
            color: "var(--muted)",
            fontSize: "0.9rem",
          }}
        >
          No setlists yet. Create your first service run-sheet with songs and
          custom slides like Communion.
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
        >
          {setlists.map((item: any) => {
            const entries = item.song_ids || [];
            const resolvedTitles = entries
              .map((entry: any) => {
                if (
                  entry &&
                  typeof entry === "object" &&
                  entry.type === "custom"
                )
                  return `Slide: ${entry.heading || "Custom"}`;
                const songId =
                  entry && typeof entry === "object" ? entry.id : entry;
                const s = songs.find((song: any) => song.id === songId);
                return s ? s.title : null;
              })
              .filter(Boolean);

            const isMenuOpen = openMenuSetlistId === item.id;
            const isExpanded = expandedId === item.id;

            return (
              <div
                key={item.id}
                className="liquid-glass"
                style={{
                  borderRadius: "1.15rem",
                  position: "relative",
                  zIndex: isMenuOpen ? 35 : 1,
                  transition: "all 0.2s ease",
                }}
              >
                {/* Clickable Setlist Header Row */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  style={{
                    padding: "1.25rem 1.5rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <span style={{ color: "var(--muted)", display: "flex" }}>
                      {isExpanded ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronRight size={18} />
                      )}
                    </span>
                    <div>
                      <h3
                        className="font-display"
                        style={{ fontSize: "1.1rem", fontWeight: 600 }}
                      >
                        {item.title || "Untitled Setlist"}
                      </h3>
                      <p
                        style={{
                          fontSize: "0.825rem",
                          color: "var(--muted)",
                          marginTop: "0.15rem",
                        }}
                      >
                        {resolvedTitles.length}{" "}
                        {resolvedTitles.length === 1 ? "item" : "items"}
                        {resolvedTitles.length > 0 &&
                          ` • ${resolvedTitles.join(", ")}`}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onPresentSetlist(item)}
                      style={{
                        padding: "0.55rem 1.15rem",
                        borderRadius: "0.75rem",
                        background: "var(--accent)",
                        color: "var(--accent-text)",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: "0.4rem",
                      }}
                    >
                      <Play size={14} fill="currentColor" /> Present
                    </button>

                    <div style={{ position: "relative" }}>
                      <button
                        onClick={() => {
                          setOpenMenuSongId(null);
                          setOpenMenuSetlistId(isMenuOpen ? null : item.id);
                        }}
                        style={{
                          padding: "0.45rem",
                          borderRadius: "0.65rem",
                          color: "var(--muted)",
                          background: isMenuOpen
                            ? "var(--surface-subtle)"
                            : "transparent",
                          display: "flex",
                        }}
                      >
                        <MoreVertical size={17} />
                      </button>

                      {isMenuOpen && (
                        <div
                          className="liquid-modal"
                          style={{
                            position: "absolute",
                            right: 0,
                            top: "calc(100% + 0.35rem)",
                            zIndex: 50,
                            minWidth: "165px",
                            borderRadius: "0.85rem",
                            padding: "0.35rem",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.15rem",
                          }}
                        >
                          <button
                            onClick={() => {
                              onEditSetlist(item);
                              setOpenMenuSetlistId(null);
                            }}
                            style={{
                              width: "100%",
                              padding: "0.5rem 0.75rem",
                              borderRadius: "0.55rem",
                              fontSize: "0.825rem",
                              fontWeight: 500,
                              color: "var(--ink)",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                              textAlign: "left",
                            }}
                          >
                            <Edit2 size={14} color="var(--muted)" /> Rename /
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setOpenMenuSetlistId(null);
                              onDeleteSetlist(item.id);
                            }}
                            style={{
                              width: "100%",
                              padding: "0.5rem 0.75rem",
                              borderRadius: "0.55rem",
                              fontSize: "0.825rem",
                              fontWeight: 500,
                              color: "#EF4444",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                              textAlign: "left",
                            }}
                          >
                            <Trash2 size={14} color="#EF4444" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Setlist Contents + Individual Song/Slide Background Selectors */}
                {isExpanded && (
                  <div
                    style={{
                      padding: "0 1.5rem 1.25rem 2.75rem",
                      borderTop: "1px solid var(--border-outer)",
                      paddingTop: "0.85rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.5rem",
                    }}
                  >
                    {entries.length === 0 ? (
                      <div
                        style={{ fontSize: "0.825rem", color: "var(--muted)" }}
                      >
                        No items in this setlist yet. Click the 3 dots → Rename
                        / Edit to add songs or custom slides.
                      </div>
                    ) : (
                      entries.map((entry: any, idx: number) => {
                        const isCustom =
                          entry &&
                          typeof entry === "object" &&
                          entry.type === "custom";
                        const songId = !isCustom
                          ? entry && typeof entry === "object"
                            ? entry.id
                            : entry
                          : null;
                        const songObj = !isCustom
                          ? songs.find((s: any) => s.id === songId)
                          : null;
                        const currentBgId =
                          (entry && typeof entry === "object"
                            ? entry.bgId
                            : "") ||
                          songObj?.default_bg ||
                          "";

                        return (
                          <div
                            key={idx}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "0.75rem",
                              padding: "0.6rem 0.85rem",
                              borderRadius: "0.75rem",
                              background: "var(--surface-solid)",
                              border: "1px solid var(--border-outer)",
                              flexWrap: "wrap",
                            }}
                          >
                            <div>
                              <span
                                style={{ fontSize: "0.85rem", fontWeight: 600 }}
                              >
                                {idx + 1}.{" "}
                                {isCustom
                                  ? entry.heading || "Custom Slide"
                                  : songObj?.title || "Unknown Song"}
                              </span>
                              <span
                                style={{
                                  fontSize: "0.75rem",
                                  color: "var(--muted)",
                                  marginLeft: "0.5rem",
                                }}
                              >
                                {isCustom
                                  ? "Custom Slide"
                                  : songObj?.artist || ""}
                              </span>
                            </div>

                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.4rem",
                              }}
                            >
                              <Film size={13} color="var(--muted)" />
                              <select
                                value={currentBgId}
                                onChange={(e) =>
                                  onChangeSetlistItemBg(
                                    item,
                                    idx,
                                    e.target.value
                                  )
                                }
                                style={{
                                  width: "auto",
                                  padding: "0.3rem 0.6rem",
                                  fontSize: "0.78rem",
                                  borderRadius: "0.5rem",
                                }}
                              >
                                <option value="">
                                  Default (
                                  {hasValidCustomMedia
                                    ? "Custom"
                                    : selectedBg.name}
                                  )
                                </option>
                                {presets.map((p: any) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })
                    )}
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
  maxLinesPerSlide,
  onNewSong,
  onPresentSong,
  openMenuSongId,
  setOpenMenuSongId,
  setOpenMenuSetlistId,
  onEditSong,
  onDeleteSong,
  presets = [],
  songBgMap,
  onChangeSongBg,
  selectedBg,
}: any) {
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.5rem",
        }}
      >
        <div>
          <h1
            className="font-display"
            style={{ fontSize: "1.6rem", fontWeight: 700 }}
          >
            Song Library
          </h1>
          <p
            style={{
              fontSize: "0.875rem",
              color: "var(--muted)",
              marginTop: "0.15rem",
            }}
          >
            Pick a custom background for each song • Auto-splits into{" "}
            {maxLinesPerSlide}-line slides
          </p>
        </div>
        <button
          onClick={onNewSong}
          style={{
            padding: "0.65rem 1.15rem",
            borderRadius: "0.8rem",
            background: "var(--accent)",
            color: "var(--accent-text)",
            fontSize: "0.875rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
          }}
        >
          <Plus size={16} /> Add Song
        </button>
      </div>

      <div style={{ position: "relative", marginBottom: "1.25rem" }}>
        <Search
          size={16}
          color="var(--muted)"
          style={{
            position: "absolute",
            left: "0.95rem",
            top: "50%",
            transform: "translateY(-50%)",
          }}
        />
        <input
          type="text"
          placeholder="Search by title or artist..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ paddingLeft: "2.5rem" }}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        {filteredSongs.map((song: any) => {
          const isMenuOpen = openMenuSongId === song.id;
          const activeSongBg = songBgMap[song.id] || "";

          return (
            <div
              key={song.id}
              className="liquid-glass"
              style={{
                borderRadius: "1.15rem",
                padding: "1.1rem 1.5rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                flexWrap: "wrap",
                position: "relative",
                zIndex: isMenuOpen ? 35 : 1,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                  }}
                >
                  <h3
                    className="font-display"
                    style={{ fontSize: "1.05rem", fontWeight: 600 }}
                  >
                    {song.title}
                  </h3>
                  {song.key && (
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        padding: "0.15rem 0.55rem",
                        borderRadius: "0.45rem",
                        background: "var(--accent-soft)",
                        color: "var(--accent)",
                      }}
                    >
                      {song.key}
                    </span>
                  )}
                </div>
                <p
                  style={{
                    fontSize: "0.825rem",
                    color: "var(--muted)",
                    marginTop: "0.15rem",
                  }}
                >
                  {song.artist || "Unknown Artist"}
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                {/* Per-Song Background Selector */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  <Film size={13} color="var(--muted)" />
                  <select
                    value={activeSongBg}
                    onChange={(e) => onChangeSongBg(song.id, e.target.value)}
                    style={{
                      width: "auto",
                      padding: "0.4rem 0.65rem",
                      fontSize: "0.78rem",
                      borderRadius: "0.6rem",
                    }}
                  >
                    <option value="">Default ({selectedBg.name})</option>
                    {presets.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => onPresentSong(song)}
                  className="liquid-pill"
                  style={{
                    padding: "0.45rem 0.9rem",
                    borderRadius: "0.7rem",
                    fontSize: "0.825rem",
                    fontWeight: 500,
                    color: "var(--ink)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                  }}
                >
                  <Maximize2 size={14} /> Project
                </button>

                <div
                  style={{ position: "relative" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => {
                      setOpenMenuSetlistId(null);
                      setOpenMenuSongId(isMenuOpen ? null : song.id);
                    }}
                    style={{
                      padding: "0.45rem",
                      borderRadius: "0.65rem",
                      color: "var(--muted)",
                      background: isMenuOpen
                        ? "var(--surface-subtle)"
                        : "transparent",
                      display: "flex",
                    }}
                  >
                    <MoreVertical size={17} />
                  </button>

                  {isMenuOpen && (
                    <div
                      className="liquid-modal"
                      style={{
                        position: "absolute",
                        right: 0,
                        top: "calc(100% + 0.35rem)",
                        zIndex: 50,
                        minWidth: "165px",
                        borderRadius: "0.85rem",
                        padding: "0.35rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.15rem",
                      }}
                    >
                      <button
                        onClick={() => {
                          onEditSong(song);
                          setOpenMenuSongId(null);
                        }}
                        style={{
                          width: "100%",
                          padding: "0.5rem 0.75rem",
                          borderRadius: "0.55rem",
                          fontSize: "0.825rem",
                          fontWeight: 500,
                          color: "var(--ink)",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          textAlign: "left",
                        }}
                      >
                        <Edit2 size={14} color="var(--muted)" /> Rename / Edit
                      </button>
                      <button
                        onClick={() => {
                          setOpenMenuSongId(null);
                          onDeleteSong(song.id);
                        }}
                        style={{
                          width: "100%",
                          padding: "0.5rem 0.75rem",
                          borderRadius: "0.55rem",
                          fontSize: "0.825rem",
                          fontWeight: 500,
                          color: "#EF4444",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          textAlign: "left",
                        }}
                      >
                        <Trash2 size={14} color="#EF4444" /> Delete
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
