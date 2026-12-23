import React, { useState, useEffect } from "react";
import "./styles.css";
// @ts-ignore
import { supabase } from "./supabase";
import {
  SettingsModal,
  SongModal,
  SetlistModal,
  formatLyricsForSlides,
} from "./AppModals";
import { SetlistsView, SongsView } from "./Views";
import { Presenter } from "./Presenter";
import { parseCustomMedia } from "./mediaHelper";
import {
  logProjectedSongs,
  getSongLicenses,
  setSongLicense,
} from "./historyHelper";
import { parsePptxFile, downloadAsPptx } from "./pptxHelper";
import { Music, ListMusic, Settings, LogOut, Sun, Moon } from "lucide-react";

const PRESET_BACKGROUNDS = [
  {
    id: "rain",
    name: "Raindrops on Glass",
    type: "video",
    url: "",
    isLight: false,
  },
  {
    id: "clouds",
    name: "Drifting Clouds",
    type: "video",
    url: "",
    isLight: false,
  },
  {
    id: "stars",
    name: "Slow Starry Sky",
    type: "video",
    url: "",
    isLight: false,
  },
  {
    id: "waves",
    name: "Calm Ocean Waves",
    type: "video",
    url: "",
    isLight: false,
  },
  {
    id: "charcoal",
    name: "Brushed Charcoal",
    type: "gradient",
    className: "bg-charcoal-grain",
    isLight: false,
  },
  {
    id: "slate",
    name: "Dark Slate Stone",
    type: "gradient",
    className: "bg-dark-slate-stone",
    isLight: false,
  },
  {
    id: "linen",
    name: "Midnight Linen",
    type: "gradient",
    className: "bg-midnight-linen",
    isLight: false,
  },
  {
    id: "paper",
    name: "Textured Cream",
    type: "gradient",
    className: "bg-warm-paper-texture",
    isLight: true,
  },
  {
    id: "royal",
    name: "Royal Sky",
    type: "gradient",
    className: "bg-royal-blue",
    isLight: false,
  },
  {
    id: "white",
    name: "Crisp White & Blue",
    type: "gradient",
    className: "bg-pure-white",
    isLight: true,
  },
];

const SLIDE_FONTS = [
  {
    id: "display",
    name: "Modern Display (Jost)",
    className: "proj-font-display",
  },
  { id: "sans", name: "Clean Sans (Inter)", className: "proj-font-sans" },
  {
    id: "serif",
    name: "Classic Serif (Playfair)",
    className: "proj-font-serif",
  },
  { id: "mono", name: "Minimalist Mono", className: "proj-font-mono" },
];

function BrandLogo({ size = 28 }: { size?: number }) {
  const svgNs = "http://w3.org";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns={svgNs}
    >
      <defs>
        <linearGradient
          id="wsGrad"
          x1="0"
          y1="0"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#wsGrad)" />
      <rect
        x="10"
        y="9"
        width="16"
        height="11"
        rx="2.5"
        fill="white"
        fillOpacity="0.35"
      />
      <rect x="8" y="13" width="20" height="13" rx="3" fill="white" />
      <path
        d="M18 16.2V22.8M15.2 19H20.8"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<"setlists" | "songs">("setlists");

  const [songs, setSongs] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ws_cache_songs") || "[]");
    } catch {
      return [];
    }
  });
  const [setlists, setSetlists] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ws_cache_setlists") || "[]");
    } catch {
      return [];
    }
  });
  const [searchQuery, setSearchQuery] = useState("");

  const [songBgMap, setSongBgMap] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem("ws_song_bgs") || "{}");
    } catch {
      return {};
    }
  });

  const [openMenuSongId, setOpenMenuSongId] = useState<string | null>(null);
  const [editingSong, setEditingSong] = useState<any | null>(null);
  const [openMenuSetlistId, setOpenMenuSetlistId] = useState<string | null>(
    null
  );
  const [editingSetlist, setEditingSetlist] = useState<any | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [maxLinesPerSlide, setMaxLinesPerSlide] = useState<number>(4);
  const [showTitleSlides, setShowTitleSlides] = useState<boolean>(true);
  const [fadeEnabled, setFadeEnabled] = useState<boolean>(true);
  const [recordHistory, setRecordHistory] = useState<boolean>(() => {
    return localStorage.getItem("ws_record_history") !== "false";
  });
  const [selectedBg, setSelectedBg] = useState<any>(PRESET_BACKGROUNDS[0]);
  const [customMediaUrl, setCustomMediaUrl] = useState("");
  const [uploadedMediaKind, setUploadedMediaKind] = useState<
    "video" | "image" | ""
  >("");
  const [customMediaFailed, setCustomMediaFailed] = useState(false);
  const [overlayDarkness] = useState(45);
  const [slideFont, setSlideFont] = useState(SLIDE_FONTS[0]);
  const [fontSize, setFontSize] = useState<"normal" | "large">("large");

  const [newSong, setNewSong] = useState<any | null>(null);
  const [showNewSetlist, setShowNewSetlist] = useState(false);
  const [newSetlistTitle, setNewSetlistTitle] = useState("");
  const [newSetlistItems, setNewSetlistItems] = useState<any[]>([]);

  const [presentingSlides, setPresentingSlides] = useState<any[] | null>(null);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("ws_record_history", String(recordHistory));
  }, [recordHistory]);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then((res: any) => setSession(res?.data?.session || null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_ev: any, s: any) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) fetchData();
  }, [session]);

  useEffect(() => {
    if (!openMenuSongId && !openMenuSetlistId) return;
    const closeMenus = () => {
      setOpenMenuSongId(null);
      setOpenMenuSetlistId(null);
    };
    window.addEventListener("click", closeMenus);
    return () => window.removeEventListener("click", closeMenus);
  }, [openMenuSongId, openMenuSetlistId]);

  function handleChangeSongBg(songId: string, bgId: string) {
    const updated = { ...songBgMap, [songId]: bgId };
    setSongBgMap(updated);
    localStorage.setItem("ws_song_bgs", JSON.stringify(updated));
  }

  async function handleChangeSetlistItemBg(
    setlistItem: any,
    itemIdx: number,
    bgId: string
  ) {
    const entries = [...(setlistItem.song_ids || [])];
    const target = entries[itemIdx];
    if (target && typeof target === "object") {
      entries[itemIdx] = { ...target, bgId };
    } else {
      entries[itemIdx] = { type: "song", id: target, bgId };
    }
    const updatedList = setlists.map((s) =>
      s.id === setlistItem.id ? { ...s, song_ids: entries } : s
    );
    setSetlists(updatedList);
    localStorage.setItem("ws_cache_setlists", JSON.stringify(updatedList));
    await supabase
      .from("setlist")
      .update({ song_ids: entries })
      .eq("id", setlistItem.id);
  }

  async function fetchData() {
    const { data: songsData } = await supabase
      .from("songs")
      .select("*")
      .order("created_at", { ascending: false });
    const { data: setlistData } = await supabase
      .from("setlist")
      .select("*")
      .order("created_at", { ascending: false });
    if (songsData) {
      setSongs(songsData);
      localStorage.setItem("ws_cache_songs", JSON.stringify(songsData));
    }
    if (setlistData) {
      setSetlists(setlistData);
      localStorage.setItem("ws_cache_setlists", JSON.stringify(setlistData));
    }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthLoading(false);
    if (error) setAuthError(error.message);
  }

  async function handleAddSong(e: React.FormEvent) {
    e.preventDefault();
    if (!newSong?.title?.trim()) return;
    const { data, error } = await supabase
      .from("songs")
      .insert([
        {
          title: newSong.title,
          artist: newSong.artist,
          key: newSong.key,
          lyrics: formatLyricsForSlides(newSong.lyrics, maxLinesPerSlide),
        },
      ])
      .select();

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
      alert("Error saving song: " + error.message);
    }
  }

  async function handleUpdateSong(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSong?.title?.trim()) return;
    const { error } = await supabase
      .from("songs")
      .update({
        title: editingSong.title,
        artist: editingSong.artist,
        key: editingSong.key,
        lyrics: formatLyricsForSlides(editingSong.lyrics, maxLinesPerSlide),
      })
      .eq("id", editingSong.id);

    if (!error) {
      setSongLicense(editingSong.id, {
        ccliNumber: editingSong.ccliNumber || "",
        copyright: editingSong.copyright || "",
      });
      setEditingSong(null);
      fetchData();
    } else {
      alert("Error updating song: " + error.message);
    }
  }

  async function handleDeleteSong(songId: string) {
    const { error } = await supabase.from("songs").delete().eq("id", songId);
    if (!error) fetchData();
    else alert("Error deleting song: " + error.message);
  }

  async function handleCreateSetlist(e: React.FormEvent) {
    e.preventDefault();
    if (!newSetlistTitle.trim()) return;
    const { error } = await supabase.from("setlist").insert([
      {
        title: newSetlistTitle,
        song_ids: newSetlistItems,
      },
    ]);
    if (!error) {
      setShowNewSetlist(false);
      fetchData();
    } else {
      alert("Error saving setlist: " + error.message);
    }
  }

  async function handleUpdateSetlist(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSetlist?.title?.trim()) return;
    const { error } = await supabase
      .from("setlist")
      .update({
        title: editingSetlist.title,
        song_ids: editingSetlist.song_ids || [],
      })
      .eq("id", editingSetlist.id);
    if (!error) {
      setEditingSetlist(null);
      fetchData();
    } else {
      alert("Error updating setlist: " + error.message);
    }
  }

  async function handleDeleteSetlist(setlistId: string) {
    const { error } = await supabase
      .from("setlist")
      .delete()
      .eq("id", setlistId);
    if (!error) fetchData();
    else alert("Error deleting setlist: " + error.message);
  }

  function buildSlidesForSong(song: any, bgId = "") {
    const effectiveBgId = bgId || songBgMap[song.id] || "";
    const slides: any[] = [];
    if (showTitleSlides) {
      slides.push({
        title: song.title,
        subtitle: song.artist || "",
        isTitleSlide: true,
        bgId: effectiveBgId,
      });
    }
    const formatted = formatLyricsForSlides(
      song.lyrics || "",
      maxLinesPerSlide
    );
    formatted
      .split("\n\n")
      .map((s: string) => s.trim())
      .filter(Boolean)
      .forEach((stanza: string) => {
        slides.push({
          title: song.title,
          text: stanza,
          isTitleSlide: false,
          bgId: effectiveBgId,
        });
      });
    return slides;
  }

  function startPresentationFromSetlist(setlistItem: any) {
    const slides: any[] = [];
    const projectedSongs: any[] = [];

    (setlistItem.song_ids || []).forEach((entry: any) => {
      if (entry && typeof entry === "object" && entry.type === "custom") {
        slides.push({
          title: entry.heading || setlistItem.title,
          heading: entry.heading,
          text: entry.body,
          isCustomSlide: true,
          isCountdown: Boolean(entry.isCountdown),
          durationSeconds: entry.durationSeconds || 300,
          position: entry.position || "center",
          bgId: entry.bgId || "",
        });
      } else {
        const songId = entry && typeof entry === "object" ? entry.id : entry;
        const bgId = entry && typeof entry === "object" ? entry.bgId || "" : "";
        const song = songs.find((s) => s.id === songId);
        if (song) {
          projectedSongs.push(song);
          slides.push(...buildSlidesForSong(song, bgId));
        }
      }
    });

    if (slides.length > 0) {
      if (recordHistory && projectedSongs.length > 0) {
        logProjectedSongs(projectedSongs, setlistItem.title);
      }
      setCurrentSlideIdx(0);
      setPresentingSlides(slides);
    } else {
      alert(
        "This setlist is empty—click the 3 dots to edit it and add songs or custom slides."
      );
    }
  }

  function startSingleSongPresentation(song: any) {
    const slides = buildSlidesForSong(song, songBgMap[song.id] || "");
    if (slides.length > 0) {
      if (recordHistory) {
        logProjectedSongs([song], "Single Song");
      }
      setCurrentSlideIdx(0);
      setPresentingSlides(slides);
    }
  }

  const parsedCustom = parseCustomMedia(customMediaUrl, uploadedMediaKind);
  const hasValidCustomMedia =
    parsedCustom.kind !== "none" && !customMediaFailed;
  const hasMediaBackground = Boolean(
    hasValidCustomMedia || selectedBg.type === "video"
  );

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
      />
    );
  }

  if (!session) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          position: "relative",
        }}
      >
        <button
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          className="liquid-glass"
          style={{
            position: "absolute",
            top: "1.25rem",
            right: "1.25rem",
            padding: "0.6rem",
            borderRadius: "0.8rem",
            color: "var(--ink)",
            display: "flex",
          }}
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div
          className="liquid-glass"
          style={{
            width: "100%",
            maxWidth: "400px",
            borderRadius: "1.5rem",
            padding: "2.5rem 2rem",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              marginBottom: "2rem",
            }}
          >
            <div style={{ marginBottom: "1rem" }}>
              <BrandLogo size={46} />
            </div>
            <h1
              className="font-display"
              style={{
                fontSize: "1.65rem",
                fontWeight: 700,
                color: "var(--ink)",
              }}
            >
              {isSignUp ? "Create an account" : "WorshipSlides"}
            </h1>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--muted)",
                marginTop: "0.35rem",
              }}
            >
              {isSignUp
                ? "Set up your worship projection workspace"
                : "Sign in to manage setlists and live slides"}
            </p>
          </div>

          {authError && (
            <div
              style={{
                marginBottom: "1.25rem",
                padding: "0.75rem 1rem",
                borderRadius: "0.75rem",
                background: "rgba(220,38,38,0.1)",
                border: "1px solid rgba(220,38,38,0.3)",
                color: "#EF4444",
                fontSize: "0.825rem",
              }}
            >
              {authError}
            </div>
          )}

          <form
            onSubmit={handleAuth}
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  fontWeight: 500,
                  color: "var(--muted)",
                  marginBottom: "0.35rem",
                }}
              >
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@church.org"
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  fontWeight: 500,
                  color: "var(--muted)",
                  marginBottom: "0.35rem",
                }}
              >
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              style={{
                marginTop: "0.5rem",
                width: "100%",
                padding: "0.75rem",
                borderRadius: "0.8rem",
                background: "var(--accent)",
                color: "var(--accent-text)",
                fontWeight: 600,
                fontSize: "0.9rem",
              }}
            >
              {authLoading
                ? "Please wait..."
                : isSignUp
                ? "Create Account"
                : "Sign In"}
            </button>
          </form>

          <div
            style={{
              marginTop: "1.5rem",
              paddingTop: "1.25rem",
              borderTop: "1px solid var(--border-outer)",
              textAlign: "center",
            }}
          >
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setAuthError("");
              }}
              style={{ fontSize: "0.85rem", color: "var(--muted)" }}
            >
              {isSignUp
                ? "Already have an account? "
                : "Don't have an account? "}
              <span style={{ color: "var(--accent)", fontWeight: 600 }}>
                {isSignUp ? "Sign in" : "Sign up"}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredSongs = songs.filter(
    (s) =>
      (s.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.artist || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        color: "var(--ink)",
      }}
    >
      <header
        className="liquid-glass"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          borderTop: "none",
          borderLeft: "none",
          borderRight: "none",
        }}
      >
        <div
          style={{
            maxWidth: "58rem",
            margin: "0 auto",
            padding: "0.85rem 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
            >
              <BrandLogo size={28} />
              <span
                className="font-display"
                style={{ fontSize: "1.2rem", fontWeight: 700 }}
              >
                WorshipSlides
              </span>
            </div>

            <nav
              className="liquid-pill"
              style={{
                display: "flex",
                padding: "0.25rem",
                borderRadius: "0.8rem",
                gap: "0.25rem",
              }}
            >
              <button
                onClick={() => setActiveTab("setlists")}
                style={{
                  padding: "0.4rem 0.9rem",
                  borderRadius: "0.6rem",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  background:
                    activeTab === "setlists"
                      ? "var(--surface-solid)"
                      : "transparent",
                  color:
                    activeTab === "setlists" ? "var(--ink)" : "var(--muted)",
                  boxShadow:
                    activeTab === "setlists"
                      ? "0 2px 6px rgba(0,0,0,0.06)"
                      : "none",
                }}
              >
                <ListMusic size={15} /> Setlists
              </button>
              <button
                onClick={() => setActiveTab("songs")}
                style={{
                  padding: "0.4rem 0.9rem",
                  borderRadius: "0.6rem",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  background:
                    activeTab === "songs"
                      ? "var(--surface-solid)"
                      : "transparent",
                  color: activeTab === "songs" ? "var(--ink)" : "var(--muted)",
                  boxShadow:
                    activeTab === "songs"
                      ? "0 2px 6px rgba(0,0,0,0.06)"
                      : "none",
                }}
              >
                <Music size={15} /> Songs ({songs.length})
              </button>
            </nav>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            {!recordHistory && (
              <button
                onClick={() => setRecordHistory(true)}
                title="Click to resume logging projected songs"
                style={{
                  padding: "0.35rem 0.7rem",
                  borderRadius: "999px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  background: "rgba(245,158,11,0.16)",
                  color: "#D97706",
                  border: "1px solid rgba(245,158,11,0.35)",
                }}
              >
                Practice Mode (History Off)
              </button>
            )}
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="liquid-pill"
              style={{
                padding: "0.5rem",
                borderRadius: "0.7rem",
                color: "var(--ink)",
                display: "flex",
              }}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="liquid-pill"
              style={{
                padding: "0.5rem 0.9rem",
                borderRadius: "0.7rem",
                fontSize: "0.85rem",
                fontWeight: 500,
                color: "var(--ink)",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
            >
              <Settings size={15} /> Settings
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              style={{
                padding: "0.5rem",
                borderRadius: "0.7rem",
                color: "var(--muted)",
                display: "flex",
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          maxWidth: "58rem",
          width: "100%",
          margin: "0 auto",
          padding: "2.5rem 1.5rem",
        }}
      >
        {activeTab === "setlists" ? (
          <SetlistsView
            setlists={setlists}
            songs={songs}
            selectedBg={selectedBg}
            hasValidCustomMedia={hasValidCustomMedia}
            maxLinesPerSlide={maxLinesPerSlide}
            onNewSetlist={() => {
              setNewSetlistTitle("");
              setNewSetlistItems([]);
              setShowNewSetlist(true);
            }}
            onPresentSetlist={startPresentationFromSetlist}
            openMenuSetlistId={openMenuSetlistId}
            setOpenMenuSetlistId={setOpenMenuSetlistId}
            setOpenMenuSongId={setOpenMenuSongId}
            onEditSetlist={(item: any) =>
              setEditingSetlist({ ...item, song_ids: item.song_ids || [] })
            }
            onDeleteSetlist={handleDeleteSetlist}
            presets={PRESET_BACKGROUNDS}
            onChangeSetlistItemBg={handleChangeSetlistItemBg}
          />
        ) : (
          <SongsView
            filteredSongs={filteredSongs}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            maxLinesPerSlide={maxLinesPerSlide}
            onNewSong={() =>
              setNewSong({
                title: "",
                artist: "",
                key: "",
                ccliNumber: "",
                copyright: "",
                lyrics: "",
              })
            }
            onPresentSong={startSingleSongPresentation}
            openMenuSongId={openMenuSongId}
            setOpenMenuSongId={setOpenMenuSongId}
            setOpenMenuSetlistId={setOpenMenuSetlistId}
            onEditSong={(song: any) => {
              const meta =
                getSongLicenses()[song.id] ||
                getSongLicenses()[song.title] ||
                {};
              setEditingSong({
                ...song,
                ccliNumber: meta.ccliNumber || "",
                copyright: meta.copyright || "",
              });
            }}
            onDeleteSong={handleDeleteSong}
            presets={PRESET_BACKGROUNDS}
            songBgMap={songBgMap}
            onChangeSongBg={handleChangeSongBg}
            selectedBg={selectedBg}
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
        setlistTitle={editingSetlist?.title || ""}
        setSetlistTitle={(val: string) =>
          setEditingSetlist({ ...editingSetlist, title: val })
        }
        songs={songs}
        items={editingSetlist?.song_ids || []}
        setItems={(updated: any[]) =>
          setEditingSetlist({ ...editingSetlist, song_ids: updated })
        }
        onSubmit={handleUpdateSetlist}
        submitLabel="Save Setlist Changes"
        presets={PRESET_BACKGROUNDS}
      />
    </div>
  );
}
