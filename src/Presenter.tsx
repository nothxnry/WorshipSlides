import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  EyeOff,
  Square,
  ExternalLink,
  Film,
  Music,
  Layers,
  Tv,
} from "lucide-react";
import { MotionCanvas } from "./MotionCanvas";
import { MediaBg } from "./mediaHelper";
import { fetchBibleSlides } from "./bibleHelper";
import { AudioDeck } from "./AudioDeck";
import {
  OutputMode,
  extractPlainLowerThirdText,
  syncProjectorPopup,
  createProjectorWindow,
} from "./projectorPopup";

export function Presenter({
  slides,
  currentIdx,
  setCurrentIdx,
  onClose,
  defaultBg,
  presets,
  customMediaUrl,
  uploadedMediaKind,
  customMediaFailed,
  setCustomMediaFailed,
  overlayDarkness,
  slideFont,
  fontSize,
  fadeEnabled,
  showCcliFooter = false,
  churchCcliLicense = "",
}: any) {
  const [fading, setFading] = useState(false);
  const [visibleIdx, setVisibleIdx] = useState(currentIdx);
  const [isBlackout, setIsBlackout] = useState(false);
  const [isCleared, setIsCleared] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const [projectorConnected, setProjectorConnected] = useState(false);
  const [liveBgOverride, setLiveBgOverride] = useState<string>("");
  const [outputMode, setOutputMode] = useState<OutputMode>("fullscreen");

  const [quickInput, setQuickInput] = useState<string>("");
  const [quickSlides, setQuickSlides] = useState<any[] | null>(null);
  const [quickIdx, setQuickIdx] = useState<number>(0);
  const [quickLoading, setQuickLoading] = useState<boolean>(false);

  const popupRef = useRef<Window | null>(null);

  useEffect(() => {
    if (!fadeEnabled) {
      setVisibleIdx(currentIdx);
      return;
    }
    setFading(true);
    const t = setTimeout(() => {
      setVisibleIdx(currentIdx);
      setFading(false);
    }, 150);
    return () => clearTimeout(t);
  }, [currentIdx, fadeEnabled]);

  const slide = slides[visibleIdx] || slides[0];
  const nextSlide = slides[currentIdx + 1] || null;
  const activeSlideOverride = quickSlides && quickSlides.length > 0 ? quickSlides[quickIdx] : null;
  const displayedSlide = activeSlideOverride || slide;
  const displayedNextSlide = activeSlideOverride ? quickSlides![quickIdx + 1] || slide : nextSlide;

  useEffect(() => {
    if (!displayedSlide?.isCountdown) return;
    setSecondsLeft(displayedSlide.durationSeconds || 300);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [displayedSlide?.isCountdown, displayedSlide?.durationSeconds, visibleIdx]);

  function resolveSlideBg(targetSlide: any) {
    if (liveBgOverride) {
      const found = presets.find((p: any) => p.id === liveBgOverride);
      if (found) return { mode: "preset", preset: found };
    }
    if (targetSlide?.bgId === "pptx-original" && (targetSlide.originalBgUrl || targetSlide.originalBgColor)) {
      return { mode: "pptx", url: targetSlide.originalBgUrl, color: targetSlide.originalBgColor || "#0F172A" };
    }
    if (targetSlide?.bgId && targetSlide.bgId !== "pptx-original") {
      const found = presets.find((p: any) => p.id === targetSlide.bgId);
      if (found) return { mode: "preset", preset: found };
    }
    const trimmed = (customMediaUrl || "").trim();
    if (trimmed.length > 0 && !customMediaFailed) return { mode: "custom", url: trimmed };
    return { mode: "preset", preset: defaultBg };
  }

  const activeBgInfo = resolveSlideBg(displayedSlide);
  const isBroadcastMode = outputMode !== "fullscreen";
  const hasMedia =
    !isBroadcastMode &&
    (activeBgInfo.mode === "custom" ||
      (activeBgInfo.mode === "pptx" && Boolean(activeBgInfo.url)) ||
      (activeBgInfo.mode === "preset" && activeBgInfo.preset.type === "video"));

  const mins = ("0" + Math.floor(secondsLeft / 60)).slice(-2);
  const secs = ("0" + (secondsLeft % 60)).slice(-2);

  useEffect(() => {
    const liveSlide = activeSlideOverride || slides[currentIdx] || slides[0];
    syncProjectorPopup({
      targetWin: popupRef.current,
      onDisconnected: () => setProjectorConnected(false),
      liveSlide,
      bgInfo: resolveSlideBg(liveSlide),
      outputMode,
      uploadedMediaKind,
      overlayDarkness,
      isBlackout,
      isCleared,
      slideFont,
      fontSize,
      mins,
      secs,
      showCcliFooter,
      churchCcliLicense,
    });
  });

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentIdx((i: number) => Math.max(i - 1, 0));
      } else if (e.key.toLowerCase() === "b") {
        setIsBlackout((b) => !b);
      } else if (e.key.toLowerCase() === "c") {
        setIsCleared((c) => !c);
      } else if (e.key.toLowerCase() === "l") {
        setOutputMode((m) => (m === "lower-third" ? "fullscreen" : "lower-third"));
      } else if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [slides.length, setCurrentIdx, onClose]);

  async function handleQuickProject(e: React.FormEvent) {
    e.preventDefault();
    const q = quickInput.trim();
    if (!q) return;
    const looksLikeBible = /^[1-3]?\s*[a-zA-Z\s]+\s+\d+(?::\d+(?:-\d+)?)?$/.test(q);
    if (looksLikeBible) {
      setQuickLoading(true);
      try {
        const { slides: bSlides } = await fetchBibleSlides(q, "web", 380);
        setQuickSlides(bSlides);
        setQuickIdx(0);
        setIsBlackout(false);
        setIsCleared(false);
      } catch {
        setQuickSlides([{ type: "custom", heading: "", text: q, isCustomSlide: true }]);
        setQuickIdx(0);
      } finally {
        setQuickLoading(false);
      }
    } else {
      setQuickSlides([{ type: "custom", heading: "", text: q, isCustomSlide: true }]);
      setQuickIdx(0);
      setIsBlackout(false);
      setIsCleared(false);
    }
  }

  const sections: Array<{ title: string; startIdx: number; count: number }> = [];
  slides.forEach((s: any, idx: number) => {
    const groupName = s.title || (s.isCustomSlide ? s.heading || "Custom Slide" : "Slide");
    const last = sections[sections.length - 1];
    if (!last || last.title !== groupName) sections.push({ title: groupName, startIdx: idx, count: 1 });
    else last.count += 1;
  });

  const videoPresets = presets.filter((p: any) => p.type === "video");
  const lowerThirdPreview = extractPlainLowerThirdText(displayedSlide, mins, secs);
  const ccliMiniText = [
    displayedSlide.title,
    displayedSlide.copyright,
    displayedSlide.ccliNumber ? `CCLI #${displayedSlide.ccliNumber}` : "",
    churchCcliLicense.trim() ? `Lic #${churchCcliLicense.trim()}` : "",
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", backgroundColor: "#060911", color: "#F8FAFC", userSelect: "none" }}>
      {/* TOP MASTER TOOLBAR */}
      <header style={{ height: "56px", padding: "0 1.15rem", borderBottom: "1px solid rgba(255,255,255,0.1)", background: "rgba(15, 23, 42, 0.72)", backdropFilter: "blur(24px) saturate(180%)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <span className="font-display" style={{ fontWeight: 700, fontSize: "1rem", color: "#fff" }}>Live Control Deck</span>
          <span style={{ fontSize: "0.74rem", fontWeight: 600, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", color: "#CBD5E1" }}>
            {currentIdx + 1} / {slides.length}
          </span>
        </div>

        <form onSubmit={handleQuickProject} style={{ display: "flex", alignItems: "center", gap: "0.35rem", flex: "1 1 220px", maxWidth: "360px" }}>
          <input
            type="text"
            placeholder="Instant Bible (e.g. Psalm 23) or text..."
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            style={{ padding: "0.35rem 0.7rem", fontSize: "0.78rem", borderRadius: "0.55rem", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)", color: "#FFFFFF" }}
          />
          <button type="submit" disabled={quickLoading} style={{ padding: "0.36rem 0.65rem", borderRadius: "0.55rem", fontSize: "0.75rem", fontWeight: 700, background: "#2563EB", color: "#FFFFFF" }}>
            {quickLoading ? "..." : "Flash"}
          </button>
          {quickSlides && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
              {quickSlides.length > 1 && (
                <>
                  <button type="button" onClick={() => setQuickIdx((i) => Math.max(0, i - 1))} disabled={quickIdx === 0} style={{ padding: "0.28rem", borderRadius: "0.4rem", background: "rgba(255,255,255,0.1)", color: "#fff", opacity: quickIdx === 0 ? 0.35 : 1 }}><ChevronLeft size={13} /></button>
                  <button type="button" onClick={() => setQuickIdx((i) => Math.min(quickSlides.length - 1, i + 1))} disabled={quickIdx === quickSlides.length - 1} style={{ padding: "0.28rem", borderRadius: "0.4rem", background: "rgba(255,255,255,0.1)", color: "#fff", opacity: quickIdx === quickSlides.length - 1 ? 0.35 : 1 }}><ChevronRight size={13} /></button>
                </>
              )}
              <button type="button" onClick={() => { setQuickSlides(null); setQuickInput(""); }} style={{ padding: "0.34rem 0.6rem", borderRadius: "0.55rem", fontSize: "0.74rem", fontWeight: 700, background: "#F59E0B", color: "#09090B", whiteSpace: "nowrap" }}>
                Resume
              </button>
            </div>
          )}
        </form>

        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <div style={{ display: "flex", padding: "0.2rem", borderRadius: "0.6rem", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", gap: "0.2rem" }}>
            <button onClick={() => setOutputMode("fullscreen")} style={{ padding: "0.26rem 0.55rem", borderRadius: "0.45rem", fontSize: "0.73rem", fontWeight: 600, background: outputMode === "fullscreen" ? "#2563EB" : "transparent", color: outputMode === "fullscreen" ? "#fff" : "#94A3B8" }}>Full</button>
            <button onClick={() => setOutputMode("lower-third")} style={{ padding: "0.26rem 0.55rem", borderRadius: "0.45rem", fontSize: "0.73rem", fontWeight: 600, background: outputMode === "lower-third" ? "#8B5CF6" : "transparent", color: outputMode === "lower-third" ? "#fff" : "#94A3B8", display: "flex", alignItems: "center", gap: "0.25rem" }}><Tv size={12} /> Lower-Third</button>
            <button onClick={() => setOutputMode("chroma-green")} style={{ padding: "0.26rem 0.55rem", borderRadius: "0.45rem", fontSize: "0.73rem", fontWeight: 700, background: outputMode === "chroma-green" ? "#16A34A" : "transparent", color: outputMode === "chroma-green" ? "#fff" : "#4ADE80" }}>OBS Chroma</button>
          </div>

          <button onClick={() => setIsCleared((c) => !c)} style={{ padding: "0.4rem 0.7rem", borderRadius: "0.6rem", fontSize: "0.76rem", fontWeight: 600, background: isCleared ? "#F59E0B" : "rgba(255,255,255,0.08)", color: isCleared ? "#09090B" : "#F8FAFC", display: "flex", alignItems: "center", gap: "0.3rem" }}><EyeOff size={13} /> Clear</button>
          <button onClick={() => setIsBlackout((b) => !b)} style={{ padding: "0.4rem 0.7rem", borderRadius: "0.6rem", fontSize: "0.76rem", fontWeight: 600, background: isBlackout ? "#EF4444" : "rgba(255,255,255,0.08)", color: "#fff", display: "flex", alignItems: "center", gap: "0.3rem" }}><Square size={12} fill="currentColor" /> Blackout</button>
          <button onClick={() => { const w = createProjectorWindow(); if (w) { popupRef.current = w; setProjectorConnected(true); } }} style={{ padding: "0.4rem 0.85rem", borderRadius: "0.6rem", fontSize: "0.76rem", fontWeight: 700, background: projectorConnected ? "#16A34A" : "#2563EB", color: "#fff", display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <ExternalLink size={13} /> {projectorConnected ? "Projector Live" : "2nd Screen"}
          </button>
          <button onClick={onClose} style={{ padding: "0.4rem 0.65rem", borderRadius: "0.6rem", background: "rgba(239,68,68,0.16)", color: "#FCA5A5", fontSize: "0.76rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.25rem" }}><X size={14} /> Exit</button>
        </div>
      </header>

      {/* 3-COLUMN WORKSPACE */}
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "225px 1fr 345px", minHeight: 0, overflow: "hidden" }}>
        {/* COLUMN 1: SERVICE ORDER */}
        <aside style={{ borderRight: "1px solid rgba(255,255,255,0.09)", background: "rgba(11, 17, 32, 0.75)", overflowY: "auto", padding: "0.85rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748B", padding: "0.2rem 0.4rem" }}>Service Order ({sections.length})</div>
          {sections.map((sec, i) => {
            const activeSec = currentIdx >= sec.startIdx && currentIdx < sec.startIdx + sec.count;
            return (
              <button key={i} onClick={() => setCurrentIdx(sec.startIdx)} style={{ padding: "0.6rem 0.75rem", borderRadius: "0.65rem", textAlign: "left", background: activeSec ? "rgba(37,99,235,0.24)" : "rgba(255,255,255,0.03)", border: activeSec ? "1px solid rgba(96,165,250,0.48)" : "1px solid rgba(255,255,255,0.05)", color: activeSec ? "#fff" : "#CBD5E1", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                <span style={{ fontSize: "0.8rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sec.title}</span>
                <span style={{ fontSize: "0.68rem", padding: "0.1rem 0.45rem", borderRadius: "999px", background: "rgba(255,255,255,0.08)", color: "#94A3B8" }}>{sec.count}</span>
              </button>
            );
          })}
        </aside>

        {/* COLUMN 2: SLIDE GRID */}
        <main style={{ overflowY: "auto", padding: "1.1rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: "0.8rem" }}>
            {slides.map((s: any, idx: number) => {
              const active = idx === currentIdx;
              const badgeColor = s.isTitleSlide ? "#3B82F6" : s.isCountdown ? "#F59E0B" : s.isCustomSlide ? "#8B5CF6" : "#10B981";
              const badgeLabel = s.isTitleSlide ? "Title" : s.isCountdown ? "Timer" : s.isCustomSlide ? "Custom" : `Slide ${idx + 1}`;
              const preview = Array.isArray(s.elements) && s.elements.length > 0 ? s.elements.map((el: any) => el.text).filter(Boolean).join(" • ") : s.isTitleSlide ? s.title : s.isCustomSlide ? s.heading || s.text : s.text;
              return (
                <button key={idx} onClick={() => setCurrentIdx(idx)} style={{ position: "relative", aspectRatio: "16 / 9", borderRadius: "0.8rem", overflow: "hidden", border: active ? "2px solid #60A5FA" : "1px solid rgba(255,255,255,0.12)", background: s.originalBgUrl ? `url(${s.originalBgUrl}) center/cover` : s.originalBgColor || "rgba(30, 41, 59, 0.7)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "0.6rem", textAlign: "left", color: "#fff" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                    <span style={{ fontSize: "0.65rem", fontWeight: 700, padding: "0.14rem 0.48rem", borderRadius: "0.38rem", background: badgeColor }}>{badgeLabel}</span>
                    {s.audioUrl && <span style={{ padding: "0.15rem 0.35rem", borderRadius: "0.35rem", background: "rgba(0,0,0,0.65)", color: "#38BDF8" }}><Music size={11} /></span>}
                  </div>
                  <div className={slideFont?.className || ""} style={{ fontSize: "0.78rem", fontWeight: 600, lineHeight: 1.32, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", textShadow: "0 1px 6px rgba(0,0,0,0.8)" }}>
                    {preview || "(Empty Slide)"}
                  </div>
                </button>
              );
            })}
          </div>
        </main>

        {/* COLUMN 3: LIVE OUTPUT + UP NEXT + AUDIO DECK + BACKGROUNDS */}
        <aside style={{ borderLeft: "1px solid rgba(255,255,255,0.09)", background: "rgba(11, 17, 32, 0.78)", padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.85rem", overflowY: "auto" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", color: "#EF4444" }}>● Live Output</span>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                <button onClick={() => setCurrentIdx((i: number) => Math.max(i - 1, 0))} disabled={currentIdx === 0} style={{ padding: "0.25rem 0.45rem", borderRadius: "0.4rem", background: "rgba(255,255,255,0.08)", color: "#fff", opacity: currentIdx === 0 ? 0.35 : 1 }}><ChevronLeft size={14} /></button>
                <button onClick={() => setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1))} disabled={currentIdx === slides.length - 1} style={{ padding: "0.25rem 0.45rem", borderRadius: "0.4rem", background: "#2563EB", color: "#fff", opacity: currentIdx === slides.length - 1 ? 0.35 : 1 }}><ChevronRight size={14} /></button>
              </div>
            </div>

            <div className={!hasMedia && !isBroadcastMode && activeBgInfo.mode === "preset" ? activeBgInfo.preset.className : ""} style={{ position: "relative", aspectRatio: "16 / 9", width: "100%", borderRadius: "0.75rem", overflow: "hidden", border: "1px solid rgba(255,255,255,0.2)", backgroundColor: outputMode === "chroma-green" ? "#00FF00" : outputMode === "lower-third" ? "#090D16" : activeBgInfo.mode === "pptx" ? activeBgInfo.color : "#020617", color: !isBroadcastMode && activeBgInfo.mode === "preset" && activeBgInfo.preset.isLight && !hasMedia ? "#0F172A" : "#FFFFFF", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0.75rem", textAlign: "center" }}>
              {!isBroadcastMode && activeBgInfo.mode === "custom" && <MediaBg url={activeBgInfo.url} uploadedKind={uploadedMediaKind} overlayDarkness={overlayDarkness} onImageError={() => setCustomMediaFailed(true)} />}
              {!isBroadcastMode && activeBgInfo.mode === "pptx" && activeBgInfo.url && <img src={activeBgInfo.url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
              {!isBroadcastMode && activeBgInfo.mode === "preset" && activeBgInfo.preset.type === "video" && <MotionCanvas mode={activeBgInfo.preset.id} />}

              {!isBlackout && !isCleared && (
                isBroadcastMode ? (
                  <div className={slideFont?.className || ""} style={{ position: "absolute", left: "0.5rem", right: "0.5rem", bottom: "0.5rem", zIndex: 10, padding: "0.45rem 0.65rem", borderRadius: "0.45rem", background: "rgba(9, 13, 22, 0.9)", border: "1px solid rgba(255,255,255,0.18)", color: "#fff", fontSize: "0.66rem", fontWeight: 600, lineHeight: 1.25, whiteSpace: "pre-line" }}>{lowerThirdPreview.main}</div>
                ) : Array.isArray(displayedSlide.elements) && displayedSlide.elements.length > 0 ? (
                  <div style={{ position: "absolute", inset: 0, zIndex: 10, opacity: fading ? 0 : 1, transition: "opacity 0.15s ease" }}>
                    {displayedSlide.elements.map((el: any) => (
                      <div key={el.id} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, width: `${el.width}%`, transform: "translate(-50%, -50%)", fontFamily: el.fontFamily || slideFont?.family || "'Jost', sans-serif", fontSize: `${Math.max(8, (el.fontSize || 3) * 3.1)}px`, fontWeight: el.bold ? 700 : 500, color: el.color || "#fff", textAlign: el.align || "center", background: el.bgBox || "transparent", padding: el.bgBox ? "0.2em 0.45em" : "0", borderRadius: "0.3em", whiteSpace: "pre-line", lineHeight: 1.28, textShadow: hasMedia ? "0 1px 6px rgba(0,0,0,0.8)" : "none" }}>{el.text}</div>
                    ))}
                  </div>
                ) : (
                  <div className={slideFont?.className || ""} style={{ position: "relative", zIndex: 10, fontSize: fontSize === "large" ? "0.92rem" : "0.78rem", fontWeight: 600, whiteSpace: "pre-line", lineHeight: 1.35, opacity: fading ? 0 : 1, transition: "opacity 0.15s ease", textShadow: hasMedia ? "0 2px 10px rgba(0,0,0,0.75)" : "none" }}>
                    {displayedSlide.isCountdown ? `${displayedSlide.heading || "Countdown"}\n${mins}:${secs}` : displayedSlide.isTitleSlide ? displayedSlide.title : displayedSlide.text || displayedSlide.heading}
                  </div>
                )
              )}

              {!isBlackout && !isCleared && !isBroadcastMode && showCcliFooter && !displayedSlide.isCustomSlide && !displayedSlide.isCountdown && ccliMiniText && (
                <div style={{ position: "absolute", left: "0.5rem", right: "0.5rem", bottom: "0.3rem", zIndex: 12, fontSize: "0.46rem", opacity: 0.75, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textShadow: hasMedia ? "0 1px 4px rgba(0,0,0,0.85)" : "none", pointerEvents: "none" }}>
                  {ccliMiniText}
                </div>
              )}

              {isBlackout && <div style={{ position: "absolute", inset: 0, zIndex: 20, background: "#000", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.72rem", fontWeight: 700, color: "#EF4444" }}>BLACKOUT ACTIVE</div>}
            </div>
          </div>

          <div style={{ padding: "0.65rem 0.8rem", borderRadius: "0.7rem", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", color: "#64748B", marginBottom: "0.25rem" }}>Up Next</div>
            <div className={slideFont?.className || ""} style={{ fontSize: "0.8rem", color: "#CBD5E1", whiteSpace: "pre-line", lineHeight: 1.35, maxHeight: "3.9em", overflow: "hidden" }}>
              {displayedNextSlide ? (displayedNextSlide.isTitleSlide ? `Title: ${displayedNextSlide.title}` : displayedNextSlide.text || displayedNextSlide.heading || "Custom Slide") : "End of presentation"}
            </div>
          </div>

          <AudioDeck activeSlide={displayedSlide} />

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", color: "#64748B", display: "flex", alignItems: "center", gap: "0.3rem" }}><Layers size={12} /> Live Background Override</span>
              {liveBgOverride && <button onClick={() => setLiveBgOverride("")} style={{ fontSize: "0.68rem", color: "#38BDF8" }}>Reset</button>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.35rem" }}>
              {videoPresets.map((p: any) => {
                const selected = liveBgOverride === p.id;
                return (
                  <button key={p.id} onClick={() => setLiveBgOverride(selected ? "" : p.id)} style={{ padding: "0.4rem 0.55rem", borderRadius: "0.5rem", fontSize: "0.72rem", fontWeight: 500, textAlign: "left", background: selected ? "rgba(37,99,235,0.28)" : "rgba(255,255,255,0.04)", border: selected ? "1px solid #3B82F6" : "1px solid rgba(255,255,255,0.08)", color: "#E2E8F0", display: "flex", alignItems: "center", gap: "0.35rem", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                    <Film size={11} color="#60A5FA" style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
