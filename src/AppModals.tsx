import React, { useState, useRef } from "react";
import {
  X,
  Plus,
  Film,
  Type,
  Check,
  Sparkles,
  Settings,
  Monitor,
  Scissors,
  Sun,
  Moon,
  Search,
  Upload,
  BarChart3,
  Download,
  Trash2,
} from "lucide-react";
import { MotionCanvas } from "./MotionCanvas";
import { MediaBg } from "./mediaHelper";
import { getProjectionHistory, clearProjectionHistory } from "./historyHelper";

export function formatLyricsForSlides(raw: string, maxLines = 4): string {
  if (!raw) return "";
  const cleaned = raw
    .split("\r\n")
    .join("\n")
    .replace(/\[[^\]]+\]/g, "\n")
    .trim();

  const blocks = cleaned
    .split("\n\n")
    .map((b) =>
      b
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    )
    .filter((lines) => lines.length > 0);

  const slides: string[] = [];
  blocks.forEach((lines) => {
    for (let i = 0; i < lines.length; i += maxLines) {
      slides.push(lines.slice(i, i + maxLines).join("\n"));
    }
  });

  return slides.join("\n\n");
}

export function SettingsModal({
  show,
  onClose,
  selectedBg,
  setSelectedBg,
  presets,
  customMediaUrl,
  setCustomMediaUrl,
  uploadedMediaKind,
  setUploadedMediaKind,
  customMediaFailed,
  setCustomMediaFailed,
  overlayDarkness,
  slideFont,
  setSlideFont,
  fonts,
  fontSize,
  setFontSize,
  hasMediaBackground,
  hasValidCustomMedia,
  theme,
  setTheme,
  maxLinesPerSlide,
  setMaxLinesPerSlide,
  showTitleSlides,
  setShowTitleSlides,
  fadeEnabled,
  setFadeEnabled,
}: any) {
  const [settingsTab, setSettingsTab] = useState<
    "projection" | "general" | "details"
  >("projection");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [historyFilter, setHistoryFilter] = useState("");
  const [historyVersion, setHistoryVersion] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!show) return null;

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith("video/");
    const kind = isVideo ? "video" : "image";
    setUploadedFileName(file.name);
    setUploadedMediaKind(kind);
    setCustomMediaFailed(false);

    // Save small images (< 2.5MB) as base64 so they persist across reloads; use fast blob URL for videos/large files
    if (!isVideo && file.size < 2.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setCustomMediaUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const objectUrl = URL.createObjectURL(file);
      setCustomMediaUrl(objectUrl);
    }
  }

  const historyLogs = settingsTab === "details" ? getProjectionHistory() : [];
  const filteredLogs = historyLogs.filter(
    (entry) =>
      entry.title.toLowerCase().includes(historyFilter.toLowerCase()) ||
      entry.source.toLowerCase().includes(historyFilter.toLowerCase()) ||
      (entry.artist || "").toLowerCase().includes(historyFilter.toLowerCase())
  );

  // Aggregate play counts per song over the 2-year window
  const songCountsMap = new Map<
    string,
    { title: string; artist: string; count: number; lastPlayed: number }
  >();
  historyLogs.forEach((entry) => {
    const key = entry.title.toLowerCase();
    const prev = songCountsMap.get(key);
    if (!prev) {
      songCountsMap.set(key, {
        title: entry.title,
        artist: entry.artist || "",
        count: 1,
        lastPlayed: entry.timestamp,
      });
    } else {
      prev.count += 1;
      if (entry.timestamp > prev.lastPlayed) prev.lastPlayed = entry.timestamp;
    }
  });
  const topSongs = Array.from(songCountsMap.values()).sort(
    (a, b) => b.count - a.count
  );

  function exportHistoryCsv() {
    const rows = [
      ["Date", "Time", "Song Title", "Artist", "Setlist / Source"],
      ...historyLogs.map((l) => {
        const d = new Date(l.timestamp);
        return [
          d.toLocaleDateString(),
          d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          `"${(l.title || "").replace(/"/g, '""')}"`,
          `"${(l.artist || "").replace(/"/g, '""')}"`,
          `"${(l.source || "").replace(/"/g, '""')}"`,
        ];
      }),
    ];
    const csvContent =
      "data:text/csv;charset=utf-8," + rows.map((r) => r.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute(
      "download",
      `worshipslides-2yr-history-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 40,
        background: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        className="liquid-modal"
        style={{
          borderRadius: "1.35rem",
          maxWidth: "560px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "1.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
          }}
        >
          <h2
            className="font-display"
            style={{ fontSize: "1.25rem", fontWeight: 700 }}
          >
            Settings & Details
          </h2>
          <button
            onClick={onClose}
            style={{ color: "var(--muted)", padding: "0.25rem" }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          className="liquid-pill"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            padding: "0.25rem",
            borderRadius: "0.8rem",
            gap: "0.25rem",
            marginBottom: "1.35rem",
          }}
        >
          <button
            type="button"
            onClick={() => setSettingsTab("general")}
            style={{
              padding: "0.5rem 0.6rem",
              borderRadius: "0.6rem",
              fontSize: "0.82rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4rem",
              background:
                settingsTab === "general"
                  ? "var(--surface-solid)"
                  : "transparent",
              color: settingsTab === "general" ? "var(--ink)" : "var(--muted)",
              boxShadow:
                settingsTab === "general"
                  ? "0 2px 6px rgba(0,0,0,0.06)"
                  : "none",
            }}
          >
            <Settings size={14} /> General
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab("projection")}
            style={{
              padding: "0.5rem 0.6rem",
              borderRadius: "0.6rem",
              fontSize: "0.82rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4rem",
              background:
                settingsTab === "projection"
                  ? "var(--surface-solid)"
                  : "transparent",
              color:
                settingsTab === "projection" ? "var(--ink)" : "var(--muted)",
              boxShadow:
                settingsTab === "projection"
                  ? "0 2px 6px rgba(0,0,0,0.06)"
                  : "none",
            }}
          >
            <Monitor size={14} /> Projection
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab("details")}
            style={{
              padding: "0.5rem 0.6rem",
              borderRadius: "0.6rem",
              fontSize: "0.82rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4rem",
              background:
                settingsTab === "details"
                  ? "var(--surface-solid)"
                  : "transparent",
              color: settingsTab === "details" ? "var(--ink)" : "var(--muted)",
              boxShadow:
                settingsTab === "details"
                  ? "0 2px 6px rgba(0,0,0,0.06)"
                  : "none",
            }}
          >
            <BarChart3 size={14} /> Advanced Details
          </button>
        </div>

        {settingsTab === "details" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
            data-v={historyVersion}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "0.6rem",
              }}
            >
              <div
                style={{
                  padding: "0.75rem",
                  borderRadius: "0.8rem",
                  border: "1px solid var(--border-outer)",
                  background: "var(--surface-solid)",
                  textAlign: "center",
                }}
              >
                <div
                  className="font-display"
                  style={{
                    fontSize: "1.35rem",
                    fontWeight: 700,
                    color: "var(--accent)",
                  }}
                >
                  {historyLogs.length}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
                  Total Projections (2 Yr)
                </div>
              </div>
              <div
                style={{
                  padding: "0.75rem",
                  borderRadius: "0.8rem",
                  border: "1px solid var(--border-outer)",
                  background: "var(--surface-solid)",
                  textAlign: "center",
                }}
              >
                <div
                  className="font-display"
                  style={{
                    fontSize: "1.35rem",
                    fontWeight: 700,
                    color: "var(--ink)",
                  }}
                >
                  {topSongs.length}
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
                  Unique Songs Used
                </div>
              </div>
              <div
                style={{
                  padding: "0.75rem",
                  borderRadius: "0.8rem",
                  border: "1px solid var(--border-outer)",
                  background: "var(--surface-solid)",
                  textAlign: "center",
                }}
              >
                <div
                  className="font-display"
                  style={{
                    fontSize: "1.35rem",
                    fontWeight: 700,
                    color: "var(--ink)",
                  }}
                >
                  730d
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
                  Retention Window
                </div>
              </div>
            </div>

            {topSongs.length > 0 && (
              <div
                style={{
                  padding: "0.85rem",
                  borderRadius: "0.85rem",
                  border: "1px solid var(--border-outer)",
                  background: "var(--surface-solid)",
                }}
              >
                <div
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "var(--muted)",
                    marginBottom: "0.5rem",
                  }}
                >
                  Song Usage Summary (Last 2 Years)
                </div>
                <div
                  style={{
                    maxHeight: "130px",
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.4rem",
                  }}
                >
                  {topSongs.map((s) => (
                    <div
                      key={s.title}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "0.8rem",
                        paddingBottom: "0.35rem",
                        borderBottom: "1px solid var(--border-outer)",
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: 600 }}>{s.title}</span>
                        {s.artist && (
                          <span
                            style={{
                              color: "var(--muted)",
                              marginLeft: "0.35rem",
                              fontSize: "0.74rem",
                            }}
                          >
                            • {s.artist}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <span
                          style={{ fontSize: "0.72rem", color: "var(--muted)" }}
                        >
                          Last: {new Date(s.lastPlayed).toLocaleDateString()}
                        </span>
                        <span
                          style={{
                            padding: "0.15rem 0.55rem",
                            borderRadius: "999px",
                            background: "var(--accent-soft)",
                            color: "var(--accent)",
                            fontWeight: 700,
                            fontSize: "0.72rem",
                          }}
                        >
                          {s.count}x
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.45rem",
                  gap: "0.5rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "var(--muted)",
                  }}
                >
                  Projection Log (Songs & Setlists)
                </span>
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  {historyLogs.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={exportHistoryCsv}
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderRadius: "0.5rem",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          background: "var(--accent-soft)",
                          color: "var(--accent)",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.3rem",
                        }}
                      >
                        <Download size={12} /> Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Clear all 2-year song projection history?"
                            )
                          ) {
                            clearProjectionHistory();
                            setHistoryVersion((v) => v + 1);
                          }
                        }}
                        style={{
                          padding: "0.3rem 0.5rem",
                          borderRadius: "0.5rem",
                          fontSize: "0.72rem",
                          color: "#EF4444",
                          border: "1px solid var(--border-outer)",
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div style={{ position: "relative", marginBottom: "0.5rem" }}>
                <Search
                  size={13}
                  color="var(--muted)"
                  style={{
                    position: "absolute",
                    left: "0.8rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                  }}
                />
                <input
                  type="text"
                  placeholder="Filter by song title or setlist name..."
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  style={{
                    paddingLeft: "2.1rem",
                    paddingTop: "0.45rem",
                    paddingBottom: "0.45rem",
                    fontSize: "0.8rem",
                  }}
                />
              </div>

              <div
                style={{
                  maxHeight: "175px",
                  overflowY: "auto",
                  border: "1px solid var(--border-outer)",
                  borderRadius: "0.8rem",
                  background: "var(--surface-solid)",
                }}
              >
                {filteredLogs.length === 0 ? (
                  <div
                    style={{
                      padding: "1.25rem",
                      textAlign: "center",
                      fontSize: "0.8rem",
                      color: "var(--muted)",
                    }}
                  >
                    No projected songs recorded yet. Present any song or setlist
                    to start tracking!
                  </div>
                ) : (
                  filteredLogs.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "0.55rem 0.85rem",
                        borderBottom: "1px solid var(--border-outer)",
                        fontSize: "0.8rem",
                        gap: "0.5rem",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{entry.title}</div>
                        <div
                          style={{ fontSize: "0.72rem", color: "var(--muted)" }}
                        >
                          {entry.source === "Single Song"
                            ? "Single Song"
                            : `Setlist: ${entry.source}`}
                        </div>
                      </div>
                      <div
                        style={{
                          textAlign: "right",
                          fontSize: "0.72rem",
                          color: "var(--muted)",
                          flexShrink: 0,
                        }}
                      >
                        <div>
                          {new Date(entry.timestamp).toLocaleDateString()}
                        </div>
                        <div>
                          {new Date(entry.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : settingsTab === "general" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.85rem 1rem",
                borderRadius: "0.85rem",
                border: "1px solid var(--border-outer)",
                background: "var(--surface-solid)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                  App Theme
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                  Blue/White Light or Black/Amber Dark
                </div>
              </div>
              <div
                className="liquid-pill"
                style={{
                  display: "flex",
                  padding: "0.2rem",
                  borderRadius: "0.65rem",
                }}
              >
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  style={{
                    padding: "0.35rem 0.7rem",
                    borderRadius: "0.45rem",
                    fontSize: "0.8rem",
                    fontWeight: 500,
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    background:
                      theme === "light"
                        ? "var(--surface-solid)"
                        : "transparent",
                    color: theme === "light" ? "var(--ink)" : "var(--muted)",
                  }}
                >
                  <Sun size={13} /> Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  style={{
                    padding: "0.35rem 0.7rem",
                    borderRadius: "0.45rem",
                    fontSize: "0.8rem",
                    fontWeight: 500,
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    background:
                      theme === "dark" ? "var(--surface-solid)" : "transparent",
                    color: theme === "dark" ? "var(--ink)" : "var(--muted)",
                  }}
                >
                  <Moon size={13} /> Dark
                </button>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.85rem 1rem",
                borderRadius: "0.85rem",
                border: "1px solid var(--border-outer)",
                background: "var(--surface-solid)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                  Max Lines Per Slide
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                  Auto-splits long verses so text fits cleanly
                </div>
              </div>
              <div
                className="liquid-pill"
                style={{
                  display: "flex",
                  padding: "0.2rem",
                  borderRadius: "0.65rem",
                }}
              >
                {[2, 4, 6].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setMaxLinesPerSlide(num)}
                    style={{
                      padding: "0.35rem 0.75rem",
                      borderRadius: "0.45rem",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      background:
                        maxLinesPerSlide === num
                          ? "var(--surface-solid)"
                          : "transparent",
                      color:
                        maxLinesPerSlide === num
                          ? "var(--ink)"
                          : "var(--muted)",
                    }}
                  >
                    {num} lines
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.85rem 1rem",
                borderRadius: "0.85rem",
                border: "1px solid var(--border-outer)",
                background: "var(--surface-solid)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                  Song Title Intro Slide
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                  Show title and artist slide before lyrics begin
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTitleSlides(!showTitleSlides)}
                style={{
                  padding: "0.4rem 0.85rem",
                  borderRadius: "0.6rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  background: showTitleSlides
                    ? "var(--accent)"
                    : "var(--surface-subtle)",
                  color: showTitleSlides
                    ? "var(--accent-text)"
                    : "var(--muted)",
                }}
              >
                {showTitleSlides ? "Enabled" : "Off"}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.85rem 1rem",
                borderRadius: "0.85rem",
                border: "1px solid var(--border-outer)",
                background: "var(--surface-solid)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                  Fade Between Songs and Slides
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                  Smooth cross-fade transition during projection
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFadeEnabled(!fadeEnabled)}
                style={{
                  padding: "0.4rem 0.85rem",
                  borderRadius: "0.6rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  background: fadeEnabled
                    ? "var(--accent)"
                    : "var(--surface-subtle)",
                  color: fadeEnabled ? "var(--accent-text)" : "var(--muted)",
                }}
              >
                {fadeEnabled ? "On" : "Off"}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div
              className={!hasMediaBackground ? selectedBg.className : ""}
              style={{
                position: "relative",
                height: "140px",
                borderRadius: "0.95rem",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "1rem",
                textAlign: "center",
                border: "1px solid var(--border-outer)",
                marginBottom: "1.25rem",
                backgroundColor: "#020617",
                color: hasMediaBackground
                  ? "#FFFFFF"
                  : selectedBg.isLight
                  ? "#0F172A"
                  : "#FFFFFF",
              }}
            >
              {hasValidCustomMedia && (
                <MediaBg
                  url={customMediaUrl}
                  uploadedKind={uploadedMediaKind}
                  overlayDarkness={overlayDarkness}
                  onImageError={() => setCustomMediaFailed(true)}
                />
              )}
              {!hasValidCustomMedia && selectedBg.type === "video" && (
                <MotionCanvas mode={selectedBg.id} />
              )}
              <span
                className={slideFont.className}
                style={{
                  position: "relative",
                  zIndex: 10,
                  fontWeight: 600,
                  fontSize: fontSize === "large" ? "1.2rem" : "1rem",
                  textShadow: hasMediaBackground
                    ? "0 2px 12px rgba(0,0,0,0.6)"
                    : "none",
                }}
              >
                Amazing grace, how sweet the sound
              </span>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.8rem",
                fontWeight: 600,
                color: "var(--muted)",
                marginBottom: "0.5rem",
              }}
            >
              <Film size={14} /> Default Motion Scene and Textured Background
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "0.5rem",
                marginBottom: "1.25rem",
              }}
            >
              {presets.map((bg: any) => {
                const isSelected =
                  !hasValidCustomMedia && selectedBg.id === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => {
                      setSelectedBg(bg);
                      setCustomMediaUrl("");
                      setUploadedMediaKind("");
                      setUploadedFileName("");
                      setCustomMediaFailed(false);
                    }}
                    style={{
                      padding: "0.55rem 0.75rem",
                      borderRadius: "0.75rem",
                      border: isSelected
                        ? "1.5px solid var(--accent)"
                        : "1px solid var(--border-outer)",
                      background: isSelected
                        ? "var(--accent-soft)"
                        : "var(--surface-solid)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "0.8rem",
                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.45rem",
                      }}
                    >
                      {bg.type === "video" ? (
                        <Film size={13} color="var(--accent)" />
                      ) : (
                        <span
                          className={bg.className}
                          style={{
                            width: "13px",
                            height: "13px",
                            borderRadius: "999px",
                            border: "1px solid rgba(128,128,128,0.3)",
                            display: "inline-block",
                          }}
                        />
                      )}
                      {bg.name}
                    </span>
                    {isSelected && <Check size={14} color="var(--accent)" />}
                  </button>
                );
              })}
            </div>

            {/* File Upload + URL Input */}
            <div style={{ marginBottom: "1.25rem" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.4rem",
                  flexWrap: "wrap",
                  gap: "0.4rem",
                }}
              >
                <label
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--muted)",
                  }}
                >
                  Custom Background (Upload File or Paste Link)
                </label>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/ogg"
                    onChange={handleFileUpload}
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      padding: "0.35rem 0.75rem",
                      borderRadius: "0.6rem",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    <Upload size={13} />{" "}
                    {uploadedFileName
                      ? `Uploaded: ${uploadedFileName.slice(0, 18)}`
                      : "Upload Image / Video"}
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={
                  customMediaUrl.startsWith("blob:") ||
                  customMediaUrl.startsWith("data:")
                    ? uploadedFileName || "Local Uploaded File"
                    : customMediaUrl
                }
                onChange={(e) => {
                  setUploadedMediaKind("");
                  setUploadedFileName("");
                  setCustomMediaUrl(e.target.value);
                  setCustomMediaFailed(false);
                }}
                placeholder="Or paste YouTube, Vimeo, Google Drive, .mp4, or image link..."
              />
            </div>

            <div style={{ marginBottom: "1.25rem" }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--muted)",
                  marginBottom: "0.5rem",
                }}
              >
                <Type size={14} /> Slideshow Font Style
              </label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "0.5rem",
                }}
              >
                {fonts.map((f: any) => {
                  const isSelected = slideFont.id === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSlideFont(f)}
                      className={f.className}
                      style={{
                        padding: "0.55rem 0.75rem",
                        borderRadius: "0.75rem",
                        border: isSelected
                          ? "1.5px solid var(--accent)"
                          : "1px solid var(--border-outer)",
                        background: isSelected
                          ? "var(--accent-soft)"
                          : "var(--surface-solid)",
                        fontSize: "0.825rem",
                        fontWeight: 600,
                        textAlign: "left",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{f.name.split(" (")[0]}</span>
                      {isSelected && <Check size={14} color="var(--accent)" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "1.5rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--muted)",
                }}
              >
                Lyric Text Size
              </span>
              <div
                className="liquid-pill"
                style={{
                  display: "flex",
                  padding: "0.2rem",
                  borderRadius: "0.65rem",
                }}
              >
                {(["normal", "large"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    style={{
                      padding: "0.3rem 0.75rem",
                      borderRadius: "0.45rem",
                      fontSize: "0.8rem",
                      fontWeight: 500,
                      textTransform: "capitalize",
                      background:
                        fontSize === sz
                          ? "var(--surface-solid)"
                          : "transparent",
                      color: fontSize === sz ? "var(--ink)" : "var(--muted)",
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
          style={{
            width: "100%",
            padding: "0.7rem",
            borderRadius: "0.8rem",
            background: "var(--accent)",
            color: "var(--accent-text)",
            fontWeight: 600,
            fontSize: "0.875rem",
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}

export function SongModal({
  title,
  song,
  setSong,
  onSubmit,
  onClose,
  submitLabel,
  maxLinesPerSlide = 4,
}: any) {
  const [fetching, setFetching] = useState(false);
  const [fetchMsg, setFetchMsg] = useState("");

  if (!song) return null;

  const slideCount = song.lyrics
    ? formatLyricsForSlides(song.lyrics, maxLinesPerSlide)
        .split("\n\n")
        .filter(Boolean).length
    : 0;

  async function handleAutoFill() {
    if (!song.title?.trim()) {
      setFetchMsg("Enter a song title first.");
      return;
    }
    setFetching(true);
    setFetchMsg("");

    try {
      const q = encodeURIComponent(
        `${song.title.trim()} ${song.artist?.trim() || ""}`.trim()
      );
      const apiUrl =
        ["https://lrclib.net", "api", "search"].join("/") + "?q=" + q;
      const res = await fetch(apiUrl);
      const results = await res.json();

      const match = Array.isArray(results)
        ? results.find(
            (r: any) => r.plainLyrics && r.plainLyrics.trim().length > 20
          )
        : null;

      if (match && match.plainLyrics) {
        const formatted = formatLyricsForSlides(
          match.plainLyrics,
          maxLinesPerSlide
        );
        setSong({
          ...song,
          title: song.title.trim() || match.trackName,
          artist: song.artist?.trim() || match.artistName || "",
          lyrics: formatted,
        });
        setFetchMsg(`Loaded "${match.trackName}" by ${match.artistName}`);
      } else if (song.artist?.trim()) {
        const artistEnc = encodeURIComponent(song.artist.trim());
        const titleEnc = encodeURIComponent(song.title.trim());
        const fallbackUrl = [
          "https://lyrics.ovh",
          "v1",
          artistEnc,
          titleEnc,
        ].join("/");
        const fallbackRes = await fetch(fallbackUrl);
        const fallbackData = await fallbackRes.json();

        if (fallbackData?.lyrics) {
          const formatted = formatLyricsForSlides(
            fallbackData.lyrics,
            maxLinesPerSlide
          );
          setSong({ ...song, lyrics: formatted });
          setFetchMsg("Lyrics found and split into slides!");
        } else {
          setFetchMsg("No exact match found—check spelling or add artist.");
        }
      } else {
        setFetchMsg("No match found—try adding the artist name.");
      }
    } catch {
      setFetchMsg("Could not reach lyrics service—try again.");
    } finally {
      setFetching(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 40,
        background: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        className="liquid-modal"
        style={{
          borderRadius: "1.35rem",
          maxWidth: "500px",
          width: "100%",
          padding: "1.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.25rem",
          }}
        >
          <h2
            className="font-display"
            style={{ fontSize: "1.25rem", fontWeight: 700 }}
          >
            {title}
          </h2>
          <button onClick={onClose} style={{ color: "var(--muted)" }}>
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          <input
            required
            placeholder="Song Title (e.g. Goodness of God)"
            value={song.title || ""}
            onChange={(e) => setSong({ ...song, title: e.target.value })}
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: "0.65rem",
            }}
          >
            <input
              placeholder="Artist (e.g. Bethel Music)"
              value={song.artist || ""}
              onChange={(e) => setSong({ ...song, artist: e.target.value })}
            />
            <input
              placeholder="Key (e.g. G)"
              value={song.key || ""}
              onChange={(e) => setSong({ ...song, key: e.target.value })}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <button
                type="button"
                onClick={handleAutoFill}
                disabled={fetching}
                style={{
                  padding: "0.5rem 0.85rem",
                  borderRadius: "0.7rem",
                  background: "var(--accent-soft)",
                  color: "var(--accent)",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <Sparkles size={14} />{" "}
                {fetching ? "Searching..." : "Auto-Fill Lyrics"}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!song.lyrics?.trim()) return;
                  setSong({
                    ...song,
                    lyrics: formatLyricsForSlides(
                      song.lyrics,
                      maxLinesPerSlide
                    ),
                  });
                  setFetchMsg(
                    `Reorganized into ${maxLinesPerSlide}-line slides!`
                  );
                }}
                style={{
                  padding: "0.5rem 0.85rem",
                  borderRadius: "0.7rem",
                  border: "1px solid var(--border-outer)",
                  background: "var(--surface-solid)",
                  color: "var(--ink)",
                  fontSize: "0.8rem",
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                }}
              >
                <Scissors size={13} /> Auto-Split ({slideCount} slides)
              </button>
            </div>

            {fetchMsg && (
              <span
                style={{
                  fontSize: "0.75rem",
                  color:
                    fetchMsg.startsWith("Loaded") ||
                    fetchMsg.startsWith("Lyrics") ||
                    fetchMsg.startsWith("Reorganized")
                      ? "#16A34A"
                      : "var(--muted)",
                }}
              >
                {fetchMsg}
              </span>
            )}
          </div>

          <textarea
            rows={8}
            required
            placeholder="Click Auto-Fill Lyrics above or paste lyrics here (blank lines separate slides)..."
            value={song.lyrics || ""}
            onChange={(e) => setSong({ ...song, lyrics: e.target.value })}
          />

          <button
            type="submit"
            style={{
              width: "100%",
              padding: "0.7rem",
              borderRadius: "0.8rem",
              background: "var(--accent)",
              color: "var(--accent-text)",
              fontWeight: 600,
              fontSize: "0.875rem",
            }}
          >
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}

const CUSTOM_SLIDE_TEMPLATES = [
  {
    label: "Countdown (5m)",
    heading: "Service Begins In",
    body: "",
    isCountdown: true,
    durationSeconds: 300,
  },
  {
    label: "Communion",
    heading: "Communion",
    body: "This is My body, broken for you.\nDo this in remembrance of Me.\n\n1 Corinthians 11:24",
  },
  {
    label: "Welcome",
    heading: "Welcome Home",
    body: "We are so glad you are worshipping with us today!",
  },
  {
    label: "Offering",
    heading: "Tithes and Offering",
    body: "Thank you for your generosity and faithfulness.",
  },
];

export function SetlistModal({
  modalTitle,
  isOpen,
  onClose,
  setlistTitle,
  setSetlistTitle,
  songs,
  items,
  setItems,
  onSubmit,
  submitLabel,
  presets = [],
}: any) {
  const [songFilter, setSongFilter] = useState("");

  if (!isOpen) return null;

  const isSongSelected = (songId: any) =>
    items.some(
      (entry: any) =>
        entry === songId ||
        (entry &&
          typeof entry === "object" &&
          entry.type === "song" &&
          entry.id === songId)
    );

  const getSongBg = (songId: any) => {
    const found = items.find(
      (entry: any) =>
        entry &&
        typeof entry === "object" &&
        entry.type === "song" &&
        entry.id === songId
    );
    return found?.bgId || "";
  };

  const toggleSong = (songId: any) => {
    if (isSongSelected(songId)) {
      setItems(
        items.filter(
          (entry: any) =>
            !(
              entry === songId ||
              (entry &&
                typeof entry === "object" &&
                entry.type === "song" &&
                entry.id === songId)
            )
        )
      );
    } else {
      setItems([...items, { type: "song", id: songId, bgId: "" }]);
    }
  };

  const setSongBg = (songId: any, bgId: string) => {
    setItems(
      items.map((entry: any) => {
        if (entry === songId) return { type: "song", id: songId, bgId };
        if (
          entry &&
          typeof entry === "object" &&
          entry.type === "song" &&
          entry.id === songId
        ) {
          return { ...entry, bgId };
        }
        return entry;
      })
    );
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setItems(copy);
  };

  const matchingSongs = songs.filter(
    (s: any) =>
      (s.title || "").toLowerCase().includes(songFilter.toLowerCase()) ||
      (s.artist || "").toLowerCase().includes(songFilter.toLowerCase())
  );

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 40,
        background: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        className="liquid-modal"
        style={{
          borderRadius: "1.35rem",
          maxWidth: "560px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "1.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.25rem",
          }}
        >
          <h2
            className="font-display"
            style={{ fontSize: "1.25rem", fontWeight: 700 }}
          >
            {modalTitle}
          </h2>
          <button onClick={onClose} style={{ color: "var(--muted)" }}>
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}
        >
          <input
            required
            placeholder="Service Name (e.g. Sunday Morning)"
            value={setlistTitle}
            onChange={(e) => setSetlistTitle(e.target.value)}
          />

          <div>
            <label
              style={{
                display: "block",
                fontSize: "0.8rem",
                fontWeight: 600,
                color: "var(--muted)",
                marginBottom: "0.4rem",
              }}
            >
              Songs and Per-Song Backgrounds
            </label>

            <div style={{ position: "relative", marginBottom: "0.5rem" }}>
              <Search
                size={14}
                color="var(--muted)"
                style={{
                  position: "absolute",
                  left: "0.85rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
              <input
                type="text"
                placeholder="Search songs to add..."
                value={songFilter}
                onChange={(e) => setSongFilter(e.target.value)}
                style={{
                  paddingLeft: "2.25rem",
                  paddingTop: "0.5rem",
                  paddingBottom: "0.5rem",
                  fontSize: "0.825rem",
                }}
              />
            </div>

            <div
              style={{
                maxHeight: "180px",
                overflowY: "auto",
                border: "1px solid var(--border-outer)",
                borderRadius: "0.8rem",
                background: "var(--surface-solid)",
              }}
            >
              {matchingSongs.length === 0 ? (
                <div
                  style={{
                    padding: "1rem",
                    textAlign: "center",
                    fontSize: "0.8rem",
                    color: "var(--muted)",
                  }}
                >
                  No matching songs found.
                </div>
              ) : (
                matchingSongs.map((song: any) => {
                  const checked = isSongSelected(song.id);
                  return (
                    <div
                      key={song.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.5rem",
                        padding: "0.55rem 0.85rem",
                        borderBottom: "1px solid var(--border-outer)",
                      }}
                    >
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.6rem",
                          cursor: "pointer",
                          fontSize: "0.85rem",
                          flex: 1,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          style={{ width: "auto" }}
                          onChange={() => toggleSong(song.id)}
                        />
                        <span style={{ fontWeight: 500 }}>{song.title}</span>
                      </label>

                      {checked && (
                        <select
                          value={getSongBg(song.id)}
                          onChange={(e) => setSongBg(song.id, e.target.value)}
                          style={{
                            width: "auto",
                            padding: "0.3rem 0.55rem",
                            fontSize: "0.75rem",
                            borderRadius: "0.5rem",
                          }}
                        >
                          <option value="">Default Theme</option>
                          {presets.map((p: any) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.45rem",
                flexWrap: "wrap",
                gap: "0.4rem",
              }}
            >
              <label
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--muted)",
                }}
              >
                Custom Slides and Countdown
              </label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  flexWrap: "wrap",
                }}
              >
                {CUSTOM_SLIDE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() =>
                      setItems([
                        ...items,
                        {
                          type: "custom",
                          ...tpl,
                          position: "center",
                          bgId: "",
                        },
                      ])
                    }
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      padding: "0.25rem 0.55rem",
                      borderRadius: "0.45rem",
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                    }}
                  >
                    + {tpl.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setItems([
                      ...items,
                      {
                        type: "custom",
                        heading: "",
                        body: "",
                        position: "center",
                        bgId: "",
                      },
                    ])
                  }
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "var(--ink)",
                    padding: "0.25rem 0.55rem",
                    borderRadius: "0.45rem",
                    border: "1px solid var(--border-outer)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.2rem",
                  }}
                >
                  <Plus size={12} /> Blank Slide
                </button>
              </div>
            </div>

            {items.map((entry: any, idx: number) => {
              if (
                !entry ||
                typeof entry !== "object" ||
                entry.type !== "custom"
              )
                return null;
              return (
                <div
                  key={idx}
                  style={{
                    padding: "0.75rem",
                    borderRadius: "0.8rem",
                    border: "1px solid var(--border-outer)",
                    background: "var(--surface-solid)",
                    marginBottom: "0.5rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.4rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        color: "var(--muted)",
                      }}
                    >
                      #{idx + 1}{" "}
                      {entry.isCountdown ? "Countdown Slide" : "Custom Slide"}
                    </span>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <select
                        value={entry.position || "center"}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = {
                            ...copy[idx],
                            position: e.target.value,
                          };
                          setItems(copy);
                        }}
                        style={{
                          width: "auto",
                          padding: "0.25rem 0.45rem",
                          fontSize: "0.72rem",
                          borderRadius: "0.45rem",
                        }}
                      >
                        <option value="center">Pos: Center</option>
                        <option value="top">Pos: Top</option>
                        <option value="bottom-left">Pos: Bottom-Left</option>
                        <option value="bottom-right">Pos: Bottom-Right</option>
                      </select>

                      <select
                        value={entry.bgId || ""}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx] = { ...copy[idx], bgId: e.target.value };
                          setItems(copy);
                        }}
                        style={{
                          width: "auto",
                          padding: "0.25rem 0.45rem",
                          fontSize: "0.72rem",
                          borderRadius: "0.45rem",
                        }}
                      >
                        <option value="">Default Theme</option>
                        {presets.map((p: any) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        style={{
                          padding: "0.2rem",
                          opacity: idx === 0 ? 0.3 : 1,
                        }}
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === items.length - 1}
                        style={{
                          padding: "0.2rem",
                          opacity: idx === items.length - 1 ? 0.3 : 1,
                        }}
                      >
                        Down
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setItems(
                            items.filter((_: any, i: number) => i !== idx)
                          )
                        }
                        style={{ color: "#EF4444" }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  <input
                    placeholder={
                      entry.isCountdown
                        ? "Countdown Label (e.g. Service Begins In)"
                        : "Slide Heading (e.g. Communion)"
                    }
                    value={entry.heading || ""}
                    onChange={(e) => {
                      const copy = [...items];
                      copy[idx] = { ...copy[idx], heading: e.target.value };
                      setItems(copy);
                    }}
                  />

                  {entry.isCountdown ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <span
                        style={{ fontSize: "0.78rem", color: "var(--muted)" }}
                      >
                        Duration (minutes):
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={Math.round((entry.durationSeconds || 300) / 60)}
                        onChange={(e) => {
                          const mins = Math.max(1, Number(e.target.value) || 5);
                          const copy = [...items];
                          copy[idx] = {
                            ...copy[idx],
                            durationSeconds: mins * 60,
                          };
                          setItems(copy);
                        }}
                        style={{ width: "80px", padding: "0.35rem 0.55rem" }}
                      />
                    </div>
                  ) : (
                    <textarea
                      rows={2}
                      placeholder="Slide text..."
                      value={entry.body || ""}
                      onChange={(e) => {
                        const copy = [...items];
                        copy[idx] = { ...copy[idx], body: e.target.value };
                        setItems(copy);
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            style={{
              width: "100%",
              padding: "0.7rem",
              borderRadius: "0.8rem",
              background: "var(--accent)",
              color: "var(--accent-text)",
              fontWeight: 600,
              fontSize: "0.875rem",
            }}
          >
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
