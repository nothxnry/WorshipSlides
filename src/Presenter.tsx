import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  EyeOff,
  Square,
  ExternalLink,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Repeat,
  Film,
  Music,
  Layers,
  Tv,
  Monitor,
  Bell,
} from "lucide-react";
import { MotionCanvas } from "./MotionCanvas";
import { MediaBg, parseCustomMedia } from "./mediaHelper";
import { fetchBibleSlides } from "./bibleHelper";
import { stripChordsFromText } from "./chordHelper";

export type OutputMode = "fullscreen" | "lower-third" | "chroma-green";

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
  const [stageConnected, setStageConnected] = useState(false);
  const [obsConnected, setObsConnected] = useState(false);
  const [liveBgOverride, setLiveBgOverride] = useState<string>("");
  const [liveCustomMedia, setLiveCustomMedia] = useState<{
    url: string;
    kind: "image" | "video";
    name: string;
  } | null>(null);
  const [outputMode, setOutputMode] = useState<OutputMode>("fullscreen");

  const [autoLoopActive, setAutoLoopActive] = useState<boolean>(false);
  const [autoLoopSeconds, setAutoLoopSeconds] = useState<number>(8);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [midiDeviceCount, setMidiDeviceCount] = useState<number>(0);
  const [showTileBgs, setShowTileBgs] = useState<boolean>(true);

  const [quickInput, setQuickInput] = useState<string>("");
  const [quickSlides, setQuickSlides] = useState<any[] | null>(null);
  const [quickIdx, setQuickIdx] = useState<number>(0);
  const [quickLoading, setQuickLoading] = useState<boolean>(false);

  const [alertInput, setAlertInput] = useState<string>("");
  const [activeAlert, setActiveAlert] = useState<string>("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioTrackName, setAudioTrackName] = useState<string>("");
  const [audioSrc, setAudioSrc] = useState<string>("");
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioLoop, setAudioLoop] = useState<boolean>(true);
  const [audioVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const popupRef = useRef<Window | null>(null);
  const stagePopupRef = useRef<Window | null>(null);
  const obsPopupRef = useRef<Window | null>(null);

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

  useEffect(() => {
    if (!autoLoopActive || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev: number) => {
        const cur = slides[prev];
        const isLoopable = (s: any) => Boolean(s?.isCustomSlide && !s?.isCountdown);

        if (isLoopable(cur)) {
          let start = prev;
          while (start > 0 && isLoopable(slides[start - 1])) start--;
          let end = prev;
          while (end < slides.length - 1 && isLoopable(slides[end + 1])) end++;

          if (end > start) {
            return prev >= end ? start : prev + 1;
          }
        }
        return prev >= slides.length - 1 ? 0 : prev + 1;
      });
    }, autoLoopSeconds * 1000);

    return () => clearInterval(interval);
  }, [autoLoopActive, autoLoopSeconds, slides, setCurrentIdx]);

  const slide = slides[visibleIdx] || slides[0];
  const nextSlide = slides[currentIdx + 1] || null;
  const activeSlideOverride =
    quickSlides && quickSlides.length > 0 ? quickSlides[quickIdx] : null;
  const displayedSlide = activeSlideOverride || slide;
  const displayedNextSlide = activeSlideOverride
    ? quickSlides![quickIdx + 1] || slide
    : nextSlide;

  useEffect(() => {
    const activeSlide = slides[currentIdx];
    if (activeSlide?.audioUrl && audioSrc !== activeSlide.audioUrl) {
      setAudioSrc(activeSlide.audioUrl);
      setAudioTrackName(activeSlide.audioName || "Slide Audio Track");
      setAudioLoop(activeSlide.audioLoop !== false);
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.volume = isMuted ? 0 : audioVolume;
          audioRef.current
            .play()
            .then(() => setIsAudioPlaying(true))
            .catch(() => {});
        }
      }, 50);
    }
  }, [currentIdx, slides]);

  useEffect(() => {
    if (!displayedSlide?.isCountdown) return;
    setSecondsLeft(displayedSlide.durationSeconds || 300);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [displayedSlide?.isCountdown, displayedSlide?.durationSeconds, visibleIdx]);

  function resolveSlideBg(targetSlide: any) {
    if (liveCustomMedia?.url) {
      return {
        mode: "custom" as const,
        url: liveCustomMedia.url,
        kind: liveCustomMedia.kind,
      };
    }
    if (liveBgOverride) {
      const found = presets.find((p: any) => p.id === liveBgOverride);
      if (found) return { mode: "preset" as const, preset: found };
    }
    if (targetSlide?.customBgUrl) {
      return {
        mode: "custom" as const,
        url: targetSlide.customBgUrl,
        kind: undefined,
      };
    }
    if (
      targetSlide?.bgId === "pptx-original" &&
      (targetSlide.originalBgUrl || targetSlide.originalBgColor)
    ) {
      return {
        mode: "pptx" as const,
        url: targetSlide.originalBgUrl,
        color: targetSlide.originalBgColor || "#0F172A",
      };
    }
    if (targetSlide?.bgId && targetSlide.bgId !== "pptx-original") {
      const found = presets.find((p: any) => p.id === targetSlide.bgId);
      if (found) return { mode: "preset" as const, preset: found };
    }
    const trimmed = (customMediaUrl || "").trim();
    if (trimmed.length > 0 && !customMediaFailed) {
      return { mode: "custom" as const, url: trimmed, kind: uploadedMediaKind || undefined };
    }
    return { mode: "preset" as const, preset: defaultBg };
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

  function extractPlainLowerThirdText(targetSlide: any): {
    main: string;
    sub: string;
  } {
    if (!targetSlide) return { main: "", sub: "" };
    if (Array.isArray(targetSlide.elements) && targetSlide.elements.length > 0) {
      return {
        main: targetSlide.elements[0]?.text || "",
        sub: targetSlide.elements[1]?.text || "",
      };
    }
    if (targetSlide.isCountdown) {
      return {
        main: `${targetSlide.heading || "Service Begins In"}  •  ${mins}:${secs}`,
        sub: "",
      };
    }
    if (targetSlide.isTitleSlide) {
      return {
        main: targetSlide.title || "",
        sub: targetSlide.subtitle || "",
      };
    }
    if (targetSlide.isCustomSlide) {
      return {
        main: targetSlide.text || targetSlide.heading || "",
        sub: targetSlide.text && targetSlide.heading ? targetSlide.heading : "",
      };
    }
    return {
      main: stripChordsFromText(targetSlide.text || ""),
      sub: targetSlide.title || "",
    };
  }

  function renderSlideInnerHtml(
    targetSlide: any,
    shadow: string,
    mode: OutputMode
  ) {
    if (!targetSlide) return "";

    if (mode === "lower-third" || mode === "chroma-green") {
      const { main, sub } = extractPlainLowerThirdText(targetSlide);
      const escMain = main
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      const escSub = sub
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      if (!escMain && !escSub) return "";

      return `
        <div style="
          position:fixed;
          left:4vw;
          right:4vw;
          bottom:4.5vh;
          padding:1.25rem 2rem;
          border-radius:1rem;
          background:rgba(9, 13, 22, 0.88);
          border:1px solid rgba(255, 255, 255, 0.16);
          box-shadow:0 12px 36px rgba(0, 0, 0, 0.55);
          text-align:center;
          color:#FFFFFF;
        ">
          <div style="font-size:clamp(1.35rem, 2.6vw, 2.3rem);font-weight:700;line-height:1.35;white-space:pre-line;">${escMain}</div>
          ${
            escSub
              ? `<div style="margin-top:0.35rem;font-size:clamp(0.85rem, 1.35vw, 1.15rem);font-weight:600;color:#93C5FD;letter-spacing:0.03em;text-transform:uppercase;">${escSub}</div>`
              : ""
          }
        </div>
      `;
    }

    const ccliParts: string[] = [];
    if (
      showCcliFooter &&
      !targetSlide.isCustomSlide &&
      !targetSlide.isCountdown
    ) {
      if (targetSlide.title) ccliParts.push(targetSlide.title);
      if (targetSlide.copyright) ccliParts.push(targetSlide.copyright);
      if (targetSlide.ccliNumber)
        ccliParts.push(`CCLI Song #${targetSlide.ccliNumber}`);
      if (churchCcliLicense.trim())
        ccliParts.push(`CCLI License #${churchCcliLicense.trim()}`);
    }
    const escFooter = ccliParts
      .join("  •  ")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const ccliFooterHtml = escFooter
      ? `<div style="position:fixed;left:2.5rem;right:2.5rem;bottom:1.25rem;text-align:center;font-size:clamp(0.72rem, 1.05vw, 0.92rem);font-weight:500;opacity:0.72;letter-spacing:0.02em;text-shadow:${shadow};pointer-events:none;">${escFooter}</div>`
      : "";

    if (Array.isArray(targetSlide.elements) && targetSlide.elements.length > 0) {
      return targetSlide.elements
        .map((el: any) => {
          const esc = (el.text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          const ff = el.fontFamily || slideFont?.family || "'Jost', sans-serif";
          return `<div style="
            position:absolute;
            left:${el.x}%;
            top:${el.y}%;
            width:${el.width}%;
            transform:translate(-50%,-50%);
            font-family:${ff};
            font-size:${el.fontSize || 3.2}vw;
            font-weight:${el.bold ? "700" : "500"};
            color:${el.color || "#FFFFFF"};
            text-align:${el.align || "center"};
            background:${el.bgBox || "transparent"};
            padding:${el.bgBox ? "0.35em 0.7em" : "0"};
            border-radius:0.4em;
            white-space:pre-line;
            line-height:1.35;
            text-shadow:${shadow};
          ">${esc}</div>`;
        })
        .join("");
    }

    if (targetSlide.isCountdown) {
      return `
        <div style="font-size:clamp(1.5rem,3vw,2.5rem);font-weight:600;opacity:0.85;margin-bottom:0.5rem;text-shadow:${shadow}">${
        targetSlide.heading || "Service Begins In"
      }</div>
        <div style="font-size:clamp(4.5rem,12vw,9rem);font-weight:700;letter-spacing:0.04em;line-height:1;text-shadow:${shadow}">${mins}:${secs}</div>
      `;
    }
    if (targetSlide.isTitleSlide) {
      return `
        <h1 style="font-size:clamp(2.75rem,6.5vw,5rem);font-weight:700;margin:0;text-shadow:${shadow}">${
        targetSlide.title || ""
      }</h1>
        ${
          targetSlide.subtitle
            ? `<p style="margin-top:0.75rem;font-size:1.65rem;opacity:0.85">${targetSlide.subtitle}</p>`
            : ""
        }
        ${ccliFooterHtml}
      `;
    }
    if (targetSlide.isCustomSlide) {
      return `
        ${
          targetSlide.heading
            ? `<h2 style="font-size:clamp(2.25rem,5vw,4rem);font-weight:700;margin:0 0 1rem;text-shadow:${shadow}">${targetSlide.heading}</h2>`
            : ""
        }
        ${
          targetSlide.text
            ? `<p style="font-size:clamp(1.4rem,3.2vw,2.5rem);line-height:1.45;white-space:pre-line;margin:0;opacity:0.92;text-shadow:${shadow}">${targetSlide.text}</p>`
            : ""
        }
      `;
    }
    const cleanCongregationLyrics = stripChordsFromText(targetSlide.text || "");
    const sz =
      fontSize === "large"
        ? "clamp(2rem,4.5vw,3.85rem)"
        : "clamp(1.5rem,3.2vw,2.75rem)";
    return `<p style="font-size:${sz};font-weight:600;line-height:1.42;white-space:pre-line;max-width:68rem;margin:0;text-shadow:${shadow}">${cleanCongregationLyrics}</p>${ccliFooterHtml}`;
  }
  function syncToPopup(targetWin: Window | null) {
    if (!targetWin || targetWin.closed) {
      setProjectorConnected(false);
      return;
    }

    const doc = targetWin.document;
    const root = doc.getElementById("ws-proj-root");
    if (!root) return;

    const liveSlide = activeSlideOverride || slides[currentIdx] || slides[0];
    const bgInfo = resolveSlideBg(liveSlide);
    const isBroadcast = outputMode !== "fullscreen";

    const parsedMedia = isBroadcast
      ? { kind: "none" as const, src: "" }
      : bgInfo.mode === "custom"
      ? parseCustomMedia(bgInfo.url, (bgInfo as any).kind || uploadedMediaKind)
      : bgInfo.mode === "pptx" && bgInfo.url
      ? { kind: "image" as const, src: bgInfo.url }
      : { kind: "none" as const, src: "" };

    const liveHasMedia =
      !isBroadcast &&
      (parsedMedia.kind !== "none" ||
        (bgInfo.mode === "preset" && bgInfo.preset.type === "video"));

    const textColor =
      !isBroadcast && bgInfo.mode === "preset" && bgInfo.preset.isLight && !liveHasMedia
        ? "#0F172A"
        : "#FFFFFF";
    const shadow = liveHasMedia ? "0 4px 24px rgba(0,0,0,0.65)" : "none";

    const posCss =
      liveSlide.position === "top"
        ? "justify-content:flex-start;align-items:center;text-align:center;padding-top:5rem;"
        : liveSlide.position === "bottom-left"
        ? "justify-content:flex-end;align-items:flex-start;text-align:left;padding-bottom:4rem;padding-left:4rem;"
        : liveSlide.position === "bottom-right"
        ? "justify-content:flex-end;align-items:flex-end;text-align:right;padding-bottom:4rem;padding-right:4rem;"
        : "justify-content:center;align-items:center;text-align:center;";

    const contentHtml =
      isBlackout || isCleared ? "" : renderSlideInnerHtml(liveSlide, shadow, outputMode);

    let mediaHtml = "";
    if (!isBlackout && !isBroadcast && parsedMedia.kind !== "none") {
      const dimLayer =
        bgInfo.mode === "pptx"
          ? ""
          : `<div style="position:fixed;inset:0;background:#000;opacity:${
              overlayDarkness / 100
            };z-index:1"></div>`;
      if (parsedMedia.kind === "youtube" || parsedMedia.kind === "vimeo") {
        mediaHtml = `<iframe src="${parsedMedia.src}" allow="autoplay; fullscreen" style="position:fixed;top:50%;left:50%;width:177.78vh;height:100vh;min-width:100%;min-height:56.25vw;transform:translate(-50%,-50%);border:none;pointer-events:none;z-index:0"></iframe>${dimLayer}`;
      } else if (parsedMedia.kind === "video") {
        mediaHtml = `<video src="${parsedMedia.src}" autoplay loop muted playsinline style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0"></video>${dimLayer}`;
      } else {
        mediaHtml = `<img src="${parsedMedia.src}" style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0" />${dimLayer}`;
      }
    }

    root.className =
      !isBlackout && !isBroadcast && bgInfo.mode === "preset" && !liveHasMedia
        ? bgInfo.preset.className || ""
        : "";
    root.style.backgroundColor = isBlackout
      ? "#000000"
      : outputMode === "chroma-green"
      ? "#00FF00"
      : outputMode === "lower-third"
      ? "#090D16"
      : bgInfo.mode === "pptx"
      ? bgInfo.color || "#0F172A"
      : bgInfo.mode === "preset" && !liveHasMedia
      ? bgInfo.preset.bgColor || (bgInfo.preset.isLight ? "#FFFFFF" : "transparent")
      : "#020617";
    root.style.color = textColor;

    (targetWin as any).__wsMotionMode =
      !isBlackout &&
      !isBroadcast &&
      bgInfo.mode === "preset" &&
      bgInfo.preset.type === "video"
        ? bgInfo.preset.id
        : "none";

    const textLayer = doc.getElementById("ws-proj-text");
    const mediaLayer = doc.getElementById("ws-proj-media");
    const alertLayer = doc.getElementById("ws-proj-alert");
    const mediaKey = `${parsedMedia.src}-${isBlackout}-${bgInfo.mode}-${outputMode}`;
    if (mediaLayer && mediaLayer.getAttribute("data-src") !== mediaKey) {
      mediaLayer.setAttribute("data-src", mediaKey);
      mediaLayer.innerHTML = mediaHtml;
    }
    if (textLayer) {
      textLayer.className = slideFont.className || "";
      const activeFamily = slideFont.family || "'Jost', sans-serif";
      textLayer.style.cssText = `position:relative;z-index:10;display:flex;flex-direction:column;width:100%;height:100%;box-sizing:border-box;padding:3rem;font-family:${activeFamily};${posCss}`;
      textLayer.innerHTML = contentHtml;
    }
    if (alertLayer) {
      if (activeAlert.trim() && !isBlackout) {
        alertLayer.style.display = "flex";
        alertLayer.textContent = activeAlert.trim();
      } else {
        alertLayer.style.display = "none";
      }
    }
  }

  function extractStageText(targetSlide: any): string {
    if (!targetSlide) return "";
    if (Array.isArray(targetSlide.elements) && targetSlide.elements.length > 0) {
      return targetSlide.elements.map((el: any) => el.text).filter(Boolean).join("\n");
    }
    if (targetSlide.isCountdown) {
      return `${targetSlide.heading || "Service Begins In"} — ${mins}:${secs}`;
    }
    if (targetSlide.isTitleSlide) {
      return `${targetSlide.title || ""}${targetSlide.subtitle ? ` (${targetSlide.subtitle})` : ""}`;
    }
    if (targetSlide.isCustomSlide) {
      return [targetSlide.heading, targetSlide.text].filter(Boolean).join("\n");
    }
    return targetSlide.text || "";
  }

  function syncToStagePopup(targetWin: Window | null) {
    if (!targetWin || targetWin.closed) {
      setStageConnected(false);
      return;
    }
    const doc = targetWin.document;
    const liveSlide = activeSlideOverride || slides[currentIdx] || slides[0];
    const upcomingSlide = activeSlideOverride
      ? quickSlides![quickIdx + 1] || slides[currentIdx]
      : slides[currentIdx + 1] || null;

    const titleEl = doc.getElementById("ws-stage-title");
    const badgeEl = doc.getElementById("ws-stage-badge");
    const timerEl = doc.getElementById("ws-stage-timer");
    const currentEl = doc.getElementById("ws-stage-current");
    const nextEl = doc.getElementById("ws-stage-next");
    const stageAlertEl = doc.getElementById("ws-stage-alert");

    if (titleEl) {
      titleEl.textContent = liveSlide?.title || (liveSlide?.isCustomSlide ? liveSlide.heading || "Custom Slide" : "WorshipSlides");
    }
    if (badgeEl) {
      const label = liveSlide?.sectionLabel || (liveSlide?.isTitleSlide ? "Title" : liveSlide?.isCountdown ? "Timer" : `Slide ${currentIdx + 1}`);
      badgeEl.textContent = label;
      badgeEl.style.backgroundColor = liveSlide?.sectionColor || "#2563EB";
    }
    if (timerEl) {
      if (liveSlide?.isCountdown) {
        timerEl.textContent = `COUNTDOWN ${mins}:${secs}`;
        timerEl.style.color = "#FBBF24";
      } else {
        timerEl.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        timerEl.style.color = "#94A3B8";
      }
    }
    if (stageAlertEl) {
      if (activeAlert.trim()) {
        stageAlertEl.style.display = "block";
        stageAlertEl.textContent = `ALERT: ${activeAlert.trim()}`;
      } else {
        stageAlertEl.style.display = "none";
      }
    }
    if (currentEl) {
      if (isBlackout) {
        currentEl.textContent = "[ SCREEN BLACKED OUT ]";
        currentEl.style.color = "#EF4444";
      } else if (isCleared) {
        currentEl.textContent = "[ TEXT CLEARED ]";
        currentEl.style.color = "#F59E0B";
      } else {
        const rawStage = extractStageText(liveSlide);
        currentEl.style.color = "#FFFFFF";
        currentEl.textContent = rawStage
          ? stripChordsFromText(rawStage)
          : "(Instrumental / Blank Slide)";
      }
    }
    if (nextEl) {
      const nextRaw = stripChordsFromText(extractStageText(upcomingSlide));
      const nextPreview = nextRaw.split("\n").slice(0, 2).join("  /  ");
      nextEl.textContent = upcomingSlide ? nextPreview || "(Blank Slide)" : "End of Setlist";
    }
  }

  function syncToObsPopup(targetWin: Window | null) {
    if (!targetWin || targetWin.closed) {
      setObsConnected(false);
      return;
    }
    const doc = targetWin.document;
    const textLayer = doc.getElementById("ws-obs-text");
    const alertLayer = doc.getElementById("ws-obs-alert");
    const liveSlide = activeSlideOverride || slides[currentIdx] || slides[0];

    if (textLayer) {
      textLayer.className = slideFont.className || "";
      textLayer.style.fontFamily = slideFont.family || "'Jost', sans-serif";
      textLayer.innerHTML =
        isBlackout || isCleared
          ? ""
          : renderSlideInnerHtml(liveSlide, "0 4px 18px rgba(0,0,0,0.85)", "lower-third");
    }
    if (alertLayer) {
      if (activeAlert.trim() && !isBlackout) {
        alertLayer.style.display = "flex";
        alertLayer.textContent = activeAlert.trim();
      } else {
        alertLayer.style.display = "none";
      }
    }
  }

  useEffect(() => {
    syncToPopup(popupRef.current);
    syncToStagePopup(stagePopupRef.current);
    syncToObsPopup(obsPopupRef.current);
  });

  const currentSongTitle = slides[currentIdx]?.title || "";
  const activeSongSections: Array<{ label: string; color: string; slideIdx: number; keyNum: number }> = [];
  if (currentSongTitle && !slides[currentIdx]?.isCustomSlide) {
    slides.forEach((s: any, idx: number) => {
      if (s.title === currentSongTitle) {
        const label = s.sectionLabel || (s.isTitleSlide ? "Title" : `Slide ${idx + 1}`);
        const prev = activeSongSections[activeSongSections.length - 1];
        if (!prev || prev.label !== label) {
          activeSongSections.push({
            label,
            color: s.sectionColor || (s.isTitleSlide ? "#3B82F6" : "#10B981"),
            slideIdx: idx,
            keyNum: activeSongSections.length + 1,
          });
        }
      }
    });
  }

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;
      if (/^[1-9]$/.test(e.key) && activeSongSections.length > 0) {
        const pillIdx = Number(e.key) - 1;
        if (activeSongSections[pillIdx]) {
          e.preventDefault();
          setAutoLoopActive(false);
          setCurrentIdx(activeSongSections[pillIdx].slideIdx);
          return;
        }
      }
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setAutoLoopActive(false);
        setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1));
      } else if (e.key === "ArrowLeft") {
        setAutoLoopActive(false);
        setCurrentIdx((i: number) => Math.max(i - 1, 0));
      } else if (e.key.toLowerCase() === "b") {
        setIsBlackout((b) => !b);
      } else if (e.key.toLowerCase() === "c") {
        setIsCleared((c) => !c);
      } else if (e.key.toLowerCase() === "l") {
        setOutputMode((m) => (m === "lower-third" ? "fullscreen" : "lower-third"));
      } else if (e.key === "?" || e.key === "/") {
        e.preventDefault();
        setShowShortcuts((s) => !s);
      } else if (e.key === "Escape") {
        if (showShortcuts) {
          setShowShortcuts(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [slides.length, setCurrentIdx, onClose, activeSongSections, showShortcuts]);

  useEffect(() => {
    const nav = navigator as any;
    if (!nav.requestMIDIAccess) return;

    let midiAccessObj: any = null;

    const handleMidiMessage = (msg: any) => {
      const [status, data1, data2] = msg.data || [];
      const cmd = status & 0xf0;

      if (cmd === 0x90 && data2 > 0) {
        if (data1 === 60) {
          setAutoLoopActive(false);
          setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1));
        } else if (data1 === 59) {
          setAutoLoopActive(false);
          setCurrentIdx((i: number) => Math.max(i - 1, 0));
        } else if (data1 === 61) {
          setIsBlackout((b) => !b);
        } else if (data1 === 62) {
          setIsCleared((c) => !c);
        } else if (data1 >= 48 && data1 <= 56) {
          const pillIdx = data1 - 48;
          if (activeSongSections[pillIdx]) {
            setAutoLoopActive(false);
            setCurrentIdx(activeSongSections[pillIdx].slideIdx);
          }
        }
      }

      if (cmd === 0xb0 && data2 >= 64) {
        if (data1 === 64 || data1 === 20) {
          setAutoLoopActive(false);
          setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1));
        } else if (data1 === 65 || data1 === 21) {
          setAutoLoopActive(false);
          setCurrentIdx((i: number) => Math.max(i - 1, 0));
        } else if (data1 === 66 || data1 === 22) {
          setIsBlackout((b) => !b);
        } else if (data1 === 67 || data1 === 23) {
          setIsCleared((c) => !c);
        }
      }

      if (cmd === 0xc0) {
        if (data1 === 0) {
          setAutoLoopActive(false);
          setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1));
        } else if (data1 === 1) {
          setAutoLoopActive(false);
          setCurrentIdx((i: number) => Math.max(i - 1, 0));
        }
      }
    };

    const bindInputs = (access: any) => {
      const inputs = Array.from(access.inputs.values());
      setMidiDeviceCount(inputs.length);
      inputs.forEach((input: any) => {
        input.onmidimessage = handleMidiMessage;
      });
    };

    nav.requestMIDIAccess().then((access: any) => {
      midiAccessObj = access;
      bindInputs(access);
      access.onstatechange = () => bindInputs(access);
    }).catch(() => {});

    return () => {
      if (midiAccessObj) {
        midiAccessObj.inputs.forEach((input: any) => {
          input.onmidimessage = null;
        });
      }
    };
  }, [slides.length, setCurrentIdx, activeSongSections]);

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
  function openProjectorWindow() {
    const win = window.open("", "WorshipSlidesProjector", "width=1280,height=720");
    if (!win) {
      alert("Pop-up blocked! Please allow pop-ups, then click 2nd Screen again.");
      return;
    }

    const stylesHtml = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join("\n");

    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>WorshipSlides Projector</title>
  ${stylesHtml}
</head>
<body style="margin:0;padding:0;overflow:hidden;background:#020617;">
  <div id="ws-proj-root" style="position:fixed;inset:0;">
    <canvas id="ws-proj-canvas" style="position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0;"></canvas>
    <div id="ws-proj-media"></div>
    <div id="ws-proj-text"></div>
    <div id="ws-proj-alert" style="display:none;position:fixed;right:2.25rem;bottom:2.25rem;z-index:30;padding:0.85rem 1.4rem;border-radius:0.85rem;background:rgba(15,23,42,0.92);border:2px solid #F59E0B;color:#FDE68A;font-size:clamp(1.1rem,1.9vw,1.65rem);font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,0.65);align-items:center;gap:0.5rem;"></div>
  </div>
  <script>
    (function() {
      var c = document.getElementById('ws-proj-canvas');
      var ctx = c.getContext('2d');
      var w = c.width = window.innerWidth;
      var h = c.height = window.innerHeight;
      window.addEventListener('resize', function() { w = c.width = window.innerWidth; h = c.height = window.innerHeight; });
      var rainStreaks = Array.from({length: 130}, function() {
        return {x: Math.random()*w, y: Math.random()*h, len: 45+Math.random()*75, speed: 9+Math.random()*9, alpha: 0.16+Math.random()*0.28, width: 0.8+Math.random()*0.8};
      });
      var glassRivulets = Array.from({length: 45}, function() {
        return {x: Math.random()*w, y: Math.random()*h, tail: 80+Math.random()*140, speed: 0.8+Math.random()*1.6, r: 1.1+Math.random()*1.1};
      });
      var clouds = Array.from({length: 8}, function(_, i) {
        return {x: (i/8)*w, y: h*(0.15+Math.random()*0.65), r: 160+Math.random()*180, s: 0.25+Math.random()*0.35};
      });
      var bokehOrbs = Array.from({length: 28}, function() {
        return {x: Math.random()*w, y: Math.random()*h, r: 35+Math.random()*75, vx: (Math.random()-0.5)*0.35, vy: -0.15-Math.random()*0.35, p: Math.random()*6.28, hue: Math.random()>0.4 ? '245, 158, 11' : '251, 191, 36'};
      });
      var embers = Array.from({length: 75}, function() {
        return {x: Math.random()*w, y: Math.random()*h, r: 1.2+Math.random()*2.6, vy: 0.6+Math.random()*1.4, sway: Math.random()*6.28, alpha: 0.35+Math.random()*0.55};
      });
      var dustMotes = Array.from({length: 90}, function() {
        return {x: Math.random()*w, y: Math.random()*h, r: 1+Math.random()*2.2, vx: (Math.random()-0.5)*0.28, vy: (Math.random()-0.5)*0.28, p: Math.random()*6.28};
      });
      var tick = 0;
      function loop() {
        tick += 0.015;
        var mode = window.__wsMotionMode || 'none';
        if (mode === 'none') {
          c.style.display = 'none';
        } else {
          c.style.display = 'block';
          if (mode === 'jesus-names') {
            ctx.fillStyle = '#050505';
            ctx.fillRect(0, 0, w, h);
            var nList = [
              'PRINCE OF PEACE  LAMB OF GOD  WONDERFUL COUNSELOR  DELIVERER  EL SHADDAI  KING OF KINGS  ',
              'JEHOVAH JIREH  CREATOR  LIVING WATER  PROTECTOR  SAVIOR  ALPHA AND OMEGA  JEHOVAH SHALOM  ',
              'EMMANUEL  LORD OF LORDS  HEALER  YAHWEH  BRIGHT AND MORNING STAR  REDEEMER  ROCK OF AGES  ',
              'DEFENDER  GREAT HIGH PRIEST  RESURRECTION AND THE LIFE  HOLY ONE  ALMIGHTY  LORD OF HOSTS  ',
              'STRONG TOWER  EVERLASTING  WAY THE TRUTH AND THE LIFE  GREAT I AM  FRIEND  CORNERSTONE  '
            ];
            var fPx = Math.max(9, Math.round(w / 92));
            ctx.font = '700 ' + fPx + 'px "Montserrat", "Inter", sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            var rH = fPx * 1.42;
            var rCount = Math.ceil(h / rH) + 1;
            for (var r = 0; r < rCount; r++) {
              var lineStr = nList[r % nList.length].repeat(4);
              var dir = r % 2 === 0 ? -1 : 1;
              var off = ((tick * 16 * dir) % 260) - 260;
              ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
              ctx.fillText(lineStr, off, r * rH + rH * 0.5);
            }
            ctx.save();
            var hSize = Math.min(w * 0.25, h * 0.46);
            ctx.font = '900 ' + hSize + 'px "Anton", "Bebas Neue", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            var pls = 0.28 + 0.08 * Math.sin(tick * 1.5);
            ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
            ctx.shadowBlur = 35;
            ctx.fillStyle = 'rgba(255, 255, 255, ' + pls + ')';
            ctx.fillText('JESUS', w * 0.5, h * 0.52);
            ctx.restore();
          } else if (mode === 'golden-curtain') {
            var gcbg = ctx.createLinearGradient(0, 0, 0, h);
            gcbg.addColorStop(0, '#140B04'); gcbg.addColorStop(0.5, '#261407'); gcbg.addColorStop(1, '#0C0602');
            ctx.fillStyle = gcbg; ctx.fillRect(0, 0, w, h);
            var gcglow = ctx.createRadialGradient(w*0.5, h*0.48, 10, w*0.5, h*0.48, w*0.52);
            gcglow.addColorStop(0, 'rgba(245,158,11,' + (0.26 + 0.06 * Math.sin(tick * 1.4)) + ')');
            gcglow.addColorStop(1, 'rgba(245,158,11,0)');
            ctx.fillStyle = gcglow; ctx.fillRect(0, 0, w, h);
            var sc = Math.max(54, Math.floor(w / 16));
            for (var si = 0; si < sc; si++) {
              var sx = (si / sc) * w + Math.sin(tick * 1.2 + si * 0.4) * 2.5;
              var sh = 0.12 + 0.18 * Math.abs(Math.sin(tick * 1.5 + si * 0.7));
              var sgrad = ctx.createLinearGradient(sx, 0, sx, h);
              sgrad.addColorStop(0, 'rgba(251,191,36,' + (sh * 1.35) + ')');
              sgrad.addColorStop(0.5, 'rgba(217,119,6,' + sh + ')');
              sgrad.addColorStop(1, 'rgba(120,53,15,0.05)');
              ctx.strokeStyle = sgrad; ctx.lineWidth = si % 3 === 0 ? 1.8 : 1;
              ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
            }
          } else if (mode === 'rain') {

          } else if (mode === 'rain') {
            var g = ctx.createLinearGradient(0,0,w,h);
            g.addColorStop(0,'#1E3A5F'); g.addColorStop(0.5,'#2E5278'); g.addColorStop(1,'#14263D');
            ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
            rainStreaks.forEach(function(st){
              var tailX = st.x + st.len * 0.08;
              var tailY = st.y - st.len;
              var grad = ctx.createLinearGradient(tailX, tailY, st.x, st.y);
              grad.addColorStop(0, 'rgba(224,242,254,0)');
              grad.addColorStop(1, 'rgba(224,242,254,' + st.alpha + ')');
              ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(st.x, st.y);
              ctx.strokeStyle = grad; ctx.lineWidth = st.width; ctx.stroke();
              st.y += st.speed; st.x -= st.speed * 0.08;
              if (st.y - st.len > h) { st.y = -10; st.x = Math.random() * (w + 100); }
            });
            glassRivulets.forEach(function(rv){
              var topY = rv.y - rv.tail;
              var trailGrad = ctx.createLinearGradient(rv.x, topY, rv.x, rv.y);
              trailGrad.addColorStop(0, 'rgba(186,230,253,0)');
              trailGrad.addColorStop(1, 'rgba(186,230,253,0.26)');
              ctx.beginPath(); ctx.moveTo(rv.x, topY); ctx.lineTo(rv.x, rv.y);
              ctx.strokeStyle = trailGrad; ctx.lineWidth = rv.r * 1.1; ctx.stroke();
              ctx.beginPath(); ctx.ellipse(rv.x, rv.y, rv.r * 0.85, rv.r * 1.25, 0, 0, 6.28);
              ctx.fillStyle = 'rgba(224,242,254,0.42)'; ctx.fill();
              rv.y += rv.speed;
              if (topY > h) { rv.y = -10; rv.x = Math.random()*w; }
            });
          } else if (mode === 'clouds') {
            var cg = ctx.createLinearGradient(0,0,w,h);
            cg.addColorStop(0,'#0F172A'); cg.addColorStop(0.5,'#1E3A8A'); cg.addColorStop(1,'#172554');
            ctx.fillStyle = cg; ctx.fillRect(0,0,w,h);
            clouds.forEach(function(cl){
              var rg = ctx.createRadialGradient(cl.x,cl.y,10,cl.x,cl.y,cl.r);
              rg.addColorStop(0,'rgba(147,197,253,0.16)');
              rg.addColorStop(1,'rgba(147,197,253,0)');
              ctx.fillStyle = rg;
              ctx.beginPath(); ctx.arc(cl.x,cl.y,cl.r,0,6.28); ctx.fill();
              cl.x += cl.s;
              if (cl.x - cl.r > w) cl.x = -cl.r;
            });
          } else if (mode === 'bokeh') {
            var bg = ctx.createLinearGradient(0,0,w,h);
            bg.addColorStop(0,'#1C1008'); bg.addColorStop(0.5,'#2E1A0B'); bg.addColorStop(1,'#0F0905');
            ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
            bokehOrbs.forEach(function(orb){
              var pulse = 0.08 + 0.12 * Math.abs(Math.sin(tick * 0.8 + orb.p));
              var rg = ctx.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, orb.r);
              rg.addColorStop(0, 'rgba(' + orb.hue + ', ' + (pulse * 1.4) + ')');
              rg.addColorStop(0.7, 'rgba(' + orb.hue + ', ' + pulse + ')');
              rg.addColorStop(1, 'rgba(' + orb.hue + ', 0)');
              ctx.fillStyle = rg;
              ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, 6.28); ctx.fill();
              orb.x += orb.vx; orb.y += orb.vy;
              if (orb.y + orb.r < 0) { orb.y = h + orb.r; orb.x = Math.random() * w; }
              if (orb.x < -orb.r) orb.x = w + orb.r;
              if (orb.x > w + orb.r) orb.x = -orb.r;
            });
          } else if (mode === 'aurora') {
            var ag = ctx.createLinearGradient(0,0,0,h);
            ag.addColorStop(0,'#020617'); ag.addColorStop(0.5,'#06202A'); ag.addColorStop(1,'#09111E');
            ctx.fillStyle = ag; ctx.fillRect(0,0,w,h);
            var ribbons = [
              { color: '16, 185, 129', yBase: 0.35, amp: 55, speed: 0.8 },
              { color: '56, 189, 248', yBase: 0.45, amp: 45, speed: 1.1 },
              { color: '139, 92, 246', yBase: 0.3, amp: 65, speed: 0.6 }
            ];
            ribbons.forEach(function(rb, idx){
              ctx.beginPath(); ctx.moveTo(0, h);
              for (var x = 0; x <= w; x += 20) {
                var y = h * rb.yBase + Math.sin(x * 0.003 + tick * rb.speed + idx) * rb.amp + Math.cos(x * 0.007 - tick * 0.5) * 20;
                ctx.lineTo(x, y);
              }
              ctx.lineTo(w, h);
              var grad = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.85);
              grad.addColorStop(0, 'rgba(' + rb.color + ', 0)');
              grad.addColorStop(0.4, 'rgba(' + rb.color + ', 0.18)');
              grad.addColorStop(1, 'rgba(' + rb.color + ', 0)');
              ctx.fillStyle = grad; ctx.fill();
            });
          } else if (mode === 'embers') {
            var eg = ctx.createLinearGradient(0,0,0,h);
            eg.addColorStop(0,'#09090B'); eg.addColorStop(0.6,'#1F110A'); eg.addColorStop(1,'#3B1708');
            ctx.fillStyle = eg; ctx.fillRect(0,0,w,h);
            embers.forEach(function(em){
              em.sway += 0.03; em.y -= em.vy; em.x += Math.sin(em.sway) * 0.6;
              if (em.y < -10) { em.y = h + 10; em.x = Math.random() * w; }
              var glow = ctx.createRadialGradient(em.x, em.y, 0, em.x, em.y, em.r * 3.5);
              glow.addColorStop(0, 'rgba(251, 146, 60, ' + em.alpha + ')');
              glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
              ctx.fillStyle = glow;
              ctx.beginPath(); ctx.arc(em.x, em.y, em.r * 3.5, 0, 6.28); ctx.fill();
            });
          } else {
            var dg = ctx.createRadialGradient(w*0.5,h*0.3,20,w*0.5,h*0.5,w);
            dg.addColorStop(0,'#1E293B'); dg.addColorStop(1,'#090D16');
            ctx.fillStyle = dg; ctx.fillRect(0,0,w,h);
            dustMotes.forEach(function(dm){
              var alpha = 0.2 + 0.45 * Math.abs(Math.sin(tick + dm.p));
              ctx.beginPath(); ctx.arc(dm.x, dm.y, dm.r, 0, 6.28);
              ctx.fillStyle = 'rgba(253, 224, 71, ' + alpha + ')'; ctx.fill();
              dm.x += dm.vx; dm.y += dm.vy;
              if (dm.x < 0) dm.x = w; if (dm.x > w) dm.x = 0;
              if (dm.y < 0) dm.y = h; if (dm.y > h) dm.y = 0;
            });
          }
        }
        requestAnimationFrame(loop);
      }
      loop();
    })();
  </script>
</body>
</html>`);
    win.document.close();
    popupRef.current = win;
    setProjectorConnected(true);
    setTimeout(() => syncToPopup(win), 60);
  }

  function openStageWindow() {
    const win = window.open("", "WorshipSlidesStageDisplay", "width=1280,height=720");
    if (!win) {
      alert("Pop-up blocked! Please allow pop-ups, then click Stage Screen again.");
      return;
    }
    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>WorshipSlides Band Stage Display</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #060911;
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.1rem 2rem;
      background: #0F172A;
      border-bottom: 2px solid #1E293B;
      flex-shrink: 0;
    }
    .left { display: flex; align-items: center; gap: 0.9rem; }
    #ws-stage-badge {
      padding: 0.35rem 0.85rem;
      border-radius: 0.5rem;
      font-size: 1.05rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    #ws-stage-title { font-size: 1.35rem; font-weight: 700; color: #E2E8F0; }
    #ws-stage-timer { font-size: 1.65rem; font-weight: 800; font-variant-numeric: tabular-nums; }
    #ws-stage-alert {
      display: none;
      padding: 0.75rem 2rem;
      background: #D97706;
      color: #09090B;
      font-size: 1.35rem;
      font-weight: 900;
      text-align: center;
      letter-spacing: 0.03em;
    }
    main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 3rem;
      text-align: center;
    }
    #ws-stage-current {
      font-size: clamp(2.3rem, 5vw, 4.4rem);
      font-weight: 800;
      line-height: 1.32;
      white-space: pre-line;
      max-width: 92vw;
    }
    footer {
      padding: 1.15rem 2rem;
      background: #0B1120;
      border-top: 2px solid #1E293B;
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-shrink: 0;
    }
    .next-label {
      font-size: 0.95rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748B;
      flex-shrink: 0;
    }
    #ws-stage-next {
      font-size: clamp(1.35rem, 2.5vw, 2.1rem);
      font-weight: 700;
      color: #38BDF8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  </style>
</head>
<body>
  <header>
    <div class="left">
      <span id="ws-stage-badge">Title</span>
      <span id="ws-stage-title">WorshipSlides</span>
    </div>
    <div id="ws-stage-timer">12:00</div>
  </header>
  <div id="ws-stage-alert"></div>
  <main>
    <div id="ws-stage-current">Ready</div>
  </main>
  <footer>
    <span class="next-label">UP NEXT →</span>
    <span id="ws-stage-next">...</span>
  </footer>
  <script>
    setInterval(function() {
      var el = document.getElementById('ws-stage-timer');
      if (el && el.textContent && el.textContent.indexOf('COUNTDOWN') === -1) {
        el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    }, 5000);
  </script>
</body>
</html>`);
    win.document.close();
    stagePopupRef.current = win;
    setStageConnected(true);
    setTimeout(() => syncToStagePopup(win), 60);
  }

  function openObsWindow() {
    const win = window.open(
      "",
      "WorshipSlidesOBSStream",
      "width=1280,height=720,menubar=no,toolbar=no,location=no,status=no"
    );
    if (!win) {
      alert("Pop-up blocked! Please allow pop-ups, then click OBS again.");
      return;
    }

    const stylesHtml = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join("\n");

    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>WorshipSlides OBS Livestream</title>
  ${stylesHtml}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #00FF00;
      overflow: hidden;
      width: 100vw;
      height: 100vh;
    }
    #ws-obs-bar {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 50;
      display: flex;
      gap: 6px;
      opacity: 0;
      transition: opacity 0.2s ease;
    }
    body:hover #ws-obs-bar { opacity: 1; }
    #ws-obs-bar button {
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid rgba(255,255,255,0.25);
      background: rgba(15, 23, 42, 0.9);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="ws-obs-bar">
    <button onclick="document.body.style.background='#00FF00'">Chroma Green</button>
    <button onclick="document.body.style.background='#090D16'">Dark Canvas</button>
  </div>
  <div id="ws-obs-text"></div>
  <div id="ws-obs-alert" style="display:none;position:fixed;right:4vw;top:4vh;z-index:30;padding:0.75rem 1.25rem;border-radius:0.75rem;background:rgba(15,23,42,0.94);border:2px solid #F59E0B;color:#FDE68A;font-size:clamp(1rem,1.7vw,1.45rem);font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,0.65);align-items:center;"></div>
</body>
</html>`);
    win.document.close();
    obsPopupRef.current = win;
    setObsConnected(true);
    setTimeout(() => syncToObsPopup(win), 60);
  }
  function handleFadeOutAudio() {
    const el = audioRef.current;
    if (!el || !isAudioPlaying) return;
    const step = el.volume / 15;
    const fadeTimer = setInterval(() => {
      if (el.volume > step) {
        el.volume = Math.max(0, el.volume - step);
      } else {
        el.pause();
        el.volume = isMuted ? 0 : audioVolume;
        setIsAudioPlaying(false);
        clearInterval(fadeTimer);
      }
    }, 120);
  }

  const sections: Array<{ title: string; startIdx: number; count: number }> = [];
  slides.forEach((s: any, idx: number) => {
    const groupName = s.title || (s.isCustomSlide ? s.heading || "Custom Slide" : "Slide");
    const last = sections[sections.length - 1];
    if (!last || last.title !== groupName) sections.push({ title: groupName, startIdx: idx, count: 1 });
    else last.count += 1;
  });

  const videoPresets = presets.filter((p: any) => p.type === "video");
  const lowerThirdPreview = extractPlainLowerThirdText(displayedSlide);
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
      <audio ref={audioRef} src={audioSrc || undefined} loop={audioLoop} onEnded={() => setIsAudioPlaying(false)} />

      {/* TOP MASTER TOOLBAR */}
      <header style={{ height: "56px", padding: "0 1.15rem", borderBottom: "1px solid rgba(255,255,255,0.1)", background: "rgba(15, 23, 42, 0.72)", backdropFilter: "blur(24px) saturate(180%)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="font-display" style={{ fontWeight: 700, fontSize: "1rem", color: "#fff" }}>Live Control Deck</span>
          <span style={{ fontSize: "0.74rem", fontWeight: 600, padding: "0.2rem 0.6rem", borderRadius: "999px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", color: "#CBD5E1" }}>
            {currentIdx + 1} / {slides.length}
          </span>
          {midiDeviceCount > 0 && (
            <span
              title={`${midiDeviceCount} MIDI / Stream Deck device connected`}
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                padding: "0.2rem 0.55rem",
                borderRadius: "999px",
                background: "rgba(16, 185, 129, 0.18)",
                border: "1px solid rgba(16, 185, 129, 0.45)",
                color: "#6EE7B7",
              }}
            >
              MIDI Ready ({midiDeviceCount})
            </span>
          )}
        </div>

        <form onSubmit={handleQuickProject} style={{ display: "flex", alignItems: "center", gap: "0.35rem", flex: "1 1 165px", maxWidth: "250px" }}>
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

        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
          <div style={{ display: "flex", alignItems: "center", padding: "0.2rem", borderRadius: "0.6rem", background: autoLoopActive ? "rgba(16,185,129,0.18)" : "rgba(255,255,255,0.07)", border: autoLoopActive ? "1px solid rgba(16,185,129,0.45)" : "1px solid rgba(255,255,255,0.1)", gap: "0.2rem" }}>
            <button
              type="button"
              onClick={() => setAutoLoopActive((a) => !a)}
              title="Auto-cycle pre-service announcement slides"
              style={{ padding: "0.26rem 0.55rem", borderRadius: "0.45rem", fontSize: "0.72rem", fontWeight: 700, background: autoLoopActive ? "#10B981" : "transparent", color: autoLoopActive ? "#052E16" : "#94A3B8", display: "flex", alignItems: "center", gap: "0.25rem", whiteSpace: "nowrap" }}
            >
              <Repeat size={12} /> {autoLoopActive ? `Loop: ${autoLoopSeconds}s` : "Loop"}
            </button>
            {autoLoopActive && (
              <select
                value={autoLoopSeconds}
                onChange={(e) => setAutoLoopSeconds(Number(e.target.value))}
                style={{ width: "auto", padding: "0.18rem 0.35rem", fontSize: "0.7rem", fontWeight: 700, background: "rgba(0,0,0,0.35)", border: "none", color: "#6EE7B7", borderRadius: "0.35rem" }}
              >
                <option value={5}>5s</option>
                <option value={8}>8s</option>
                <option value={12}>12s</option>
                <option value={15}>15s</option>
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowTileBgs((v) => !v)}
            title="Show or hide backgrounds on slide tiles"
            style={{
              padding: "0.4rem 0.6rem",
              borderRadius: "0.6rem",
              fontSize: "0.72rem",
              fontWeight: 600,
              background: showTileBgs ? "rgba(56,189,248,0.18)" : "rgba(255,255,255,0.08)",
              border: showTileBgs ? "1px solid rgba(56,189,248,0.4)" : "1px solid rgba(255,255,255,0.1)",
              color: showTileBgs ? "#7DD3FC" : "#94A3B8",
              whiteSpace: "nowrap",
            }}
          >
            {showTileBgs ? "Tile Bg: ON" : "Tile Bg: OFF"}
          </button>

          <div style={{ display: "flex", padding: "0.2rem", borderRadius: "0.6rem", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", gap: "0.2rem" }}>
            <button type="button" onClick={() => setOutputMode("fullscreen")} style={{ padding: "0.26rem 0.5rem", borderRadius: "0.45rem", fontSize: "0.72rem", fontWeight: 600, background: outputMode === "fullscreen" ? "#2563EB" : "transparent", color: outputMode === "fullscreen" ? "#fff" : "#94A3B8" }}>Full</button>
            <button type="button" onClick={() => setOutputMode("lower-third")} style={{ padding: "0.26rem 0.5rem", borderRadius: "0.45rem", fontSize: "0.72rem", fontWeight: 600, background: outputMode === "lower-third" ? "#8B5CF6" : "transparent", color: outputMode === "lower-third" ? "#fff" : "#94A3B8", display: "flex", alignItems: "center", gap: "0.25rem" }}><Tv size={12} /> Lower-Third</button>
            <button type="button" onClick={() => setOutputMode("chroma-green")} style={{ padding: "0.26rem 0.5rem", borderRadius: "0.45rem", fontSize: "0.72rem", fontWeight: 700, background: outputMode === "chroma-green" ? "#16A34A" : "transparent", color: outputMode === "chroma-green" ? "#fff" : "#4ADE80" }}>OBS Chroma</button>
          </div>

          <button type="button" onClick={() => setIsCleared((c) => !c)} style={{ padding: "0.4rem 0.65rem", borderRadius: "0.6rem", fontSize: "0.75rem", fontWeight: 600, background: isCleared ? "#F59E0B" : "rgba(255,255,255,0.08)", color: isCleared ? "#09090B" : "#F8FAFC", display: "flex", alignItems: "center", gap: "0.3rem" }}><EyeOff size={13} /> Clear</button>
          <button type="button" onClick={() => setIsBlackout((b) => !b)} style={{ padding: "0.4rem 0.65rem", borderRadius: "0.6rem", fontSize: "0.75rem", fontWeight: 600, background: isBlackout ? "#EF4444" : "rgba(255,255,255,0.08)", color: "#fff", display: "flex", alignItems: "center", gap: "0.3rem" }}><Square size={12} fill="currentColor" /> Blackout</button>
          <button
            type="button"
            onClick={openObsWindow}
            title="Open Borderless OBS Livestream Lower-Thirds Window"
            style={{
              padding: "0.4rem 0.7rem",
              borderRadius: "0.6rem",
              fontSize: "0.75rem",
              fontWeight: 700,
              background: obsConnected ? "#059669" : "rgba(16,185,129,0.18)",
              border: "1px solid rgba(52,211,153,0.4)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
            }}
          >
            <Tv size={13} /> {obsConnected ? "OBS Live" : "OBS"}
          </button>
          <button type="button" onClick={openStageWindow} title="Open Band Foldback Stage Display" style={{ padding: "0.4rem 0.75rem", borderRadius: "0.6rem", fontSize: "0.75rem", fontWeight: 700, background: stageConnected ? "#7C3AED" : "rgba(139,92,246,0.22)", border: "1px solid rgba(167,139,250,0.4)", color: "#fff", display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <Monitor size={13} /> {stageConnected ? "Stage Live" : "Stage"}
          </button>
          <button type="button" onClick={openProjectorWindow} style={{ padding: "0.4rem 0.8rem", borderRadius: "0.6rem", fontSize: "0.75rem", fontWeight: 700, background: projectorConnected ? "#16A34A" : "#2563EB", color: "#fff", display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <ExternalLink size={13} /> {projectorConnected ? "Projector Live" : "2nd Screen"}
          </button>
          <button
            type="button"
            onClick={() => setShowShortcuts((s) => !s)}
            title="Keyboard Shortcuts (?)"
            style={{
              padding: "0.4rem 0.58rem",
              borderRadius: "0.6rem",
              background: showShortcuts ? "#2563EB" : "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#E2E8F0",
              fontSize: "0.75rem",
              fontWeight: 700,
            }}
          >
            ?
          </button>
          <button type="button" onClick={onClose} style={{ padding: "0.4rem 0.6rem", borderRadius: "0.6rem", background: "rgba(239,68,68,0.16)", color: "#FCA5A5", fontSize: "0.75rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.25rem" }}><X size={14} /> Exit</button>
        </div>
      </header>

      {/* 3-COLUMN WORKSPACE */}
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "225px 1fr 345px", minHeight: 0, overflow: "hidden" }}>
        <aside style={{ borderRight: "1px solid rgba(255,255,255,0.09)", background: "rgba(11, 17, 32, 0.75)", overflowY: "auto", padding: "0.85rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748B", padding: "0.2rem 0.4rem" }}>Service Order ({sections.length})</div>
          {sections.map((sec, i) => {
            const activeSec = currentIdx >= sec.startIdx && currentIdx < sec.startIdx + sec.count;
            return (
              <button key={i} type="button" onClick={() => { if (!slides[sec.startIdx]?.isCustomSlide) setAutoLoopActive(false); setCurrentIdx(sec.startIdx); }} style={{ padding: "0.6rem 0.75rem", borderRadius: "0.65rem", textAlign: "left", background: activeSec ? "rgba(37,99,235,0.24)" : "rgba(255,255,255,0.03)", border: activeSec ? "1px solid rgba(96,165,250,0.48)" : "1px solid rgba(255,255,255,0.05)", color: activeSec ? "#fff" : "#CBD5E1", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                <span style={{ fontSize: "0.8rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sec.title}</span>
                <span style={{ fontSize: "0.68rem", padding: "0.1rem 0.45rem", borderRadius: "999px", background: "rgba(255,255,255,0.08)", color: "#94A3B8" }}>{sec.count}</span>
              </button>
            );
          })}
        </aside>

        {/* COLUMN 2: COLOR-CODED QUICK-JUMP PILLS + SLIDE GRID */}
        <main style={{ overflowY: "auto", padding: "1.1rem", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {activeSongSections.length > 1 && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", padding: "0.55rem 0.75rem", borderRadius: "0.75rem", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#94A3B8", marginRight: "0.25rem" }}>
                Jump ({currentSongTitle}):
              </span>
              {activeSongSections.map((pill) => {
                const isCurrentPill =
                  slides[currentIdx]?.title === currentSongTitle &&
                  (slides[currentIdx]?.sectionLabel || (slides[currentIdx]?.isTitleSlide ? "Title" : "")) === pill.label;
                return (
                  <button
                    key={`${pill.label}-${pill.slideIdx}`}
                    type="button"
                    onClick={() => { setAutoLoopActive(false); setCurrentIdx(pill.slideIdx); }}
                    style={{
                      padding: "0.3rem 0.65rem",
                      borderRadius: "999px",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      background: isCurrentPill ? pill.color : "rgba(255,255,255,0.07)",
                      border: `1px solid ${pill.color}`,
                      color: "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    {pill.keyNum <= 9 && (
                      <span style={{ fontSize: "0.62rem", opacity: 0.85, padding: "0.02rem 0.3rem", borderRadius: "0.25rem", background: "rgba(0,0,0,0.35)" }}>
                        {pill.keyNum}
                      </span>
                    )}
                    {pill.label}
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: "0.8rem" }}>
            {slides.map((s: any, idx: number) => {
              const active = idx === currentIdx;
              const badgeColor = s.sectionColor || (s.isTitleSlide ? "#3B82F6" : s.isCountdown ? "#F59E0B" : s.isCustomSlide ? "#8B5CF6" : "#10B981");
              const badgeLabel = s.sectionLabel || (s.isTitleSlide ? "Title" : s.isCountdown ? "Timer" : s.isCustomSlide ? "Custom" : `Slide ${idx + 1}`);
              const preview = Array.isArray(s.elements) && s.elements.length > 0 ? s.elements.map((el: any) => el.text).filter(Boolean).join(" • ") : s.isTitleSlide ? s.title : s.isCustomSlide ? s.heading || s.text : stripChordsFromText(s.text || "");
              const tileBgInfo = resolveSlideBg(s);
              const thumbBg = !showTileBgs
                ? "rgba(30, 41, 59, 0.7)"
                : s.customBgUrl
                ? `linear-gradient(rgba(2,6,23,0.42), rgba(2,6,23,0.52)), url(${s.customBgUrl}) center/cover`
                : s.originalBgUrl
                ? `url(${s.originalBgUrl}) center/cover`
                : s.originalBgColor
                ? s.originalBgColor
                : tileBgInfo.mode === "preset"
                ? tileBgInfo.preset.bgColor || "#0F172A"
                : "rgba(30, 41, 59, 0.7)";
              const tileTextColor =
                showTileBgs && tileBgInfo.mode === "preset" && tileBgInfo.preset.isLight && !s.customBgUrl
                  ? "#0F172A"
                  : "#FFFFFF";
              return (
                <button
                  key={idx}
                  type="button"
                  className={showTileBgs && tileBgInfo.mode === "preset" ? tileBgInfo.preset.className : ""}
                  onClick={() => { if (!s.isCustomSlide) setAutoLoopActive(false); setCurrentIdx(idx); }}
                  style={{ position: "relative", aspectRatio: "16 / 9", borderRadius: "0.8rem", overflow: "hidden", border: active ? "2px solid #60A5FA" : "1px solid rgba(255,255,255,0.12)", background: thumbBg, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "0.6rem", textAlign: "left", color: tileTextColor }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: "0.25rem" }}>
                    <span style={{ fontSize: "0.65rem", fontWeight: 700, padding: "0.14rem 0.48rem", borderRadius: "0.38rem", background: badgeColor, color: "#FFFFFF" }}>{badgeLabel}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      {s.customBgUrl && <span style={{ padding: "0.14rem 0.38rem", borderRadius: "0.35rem", background: "rgba(124,58,237,0.85)", color: "#fff", fontSize: "0.6rem", fontWeight: 700 }}>Media</span>}
                      {s.audioUrl && <span style={{ padding: "0.15rem 0.35rem", borderRadius: "0.35rem", background: "rgba(0,0,0,0.65)", color: "#38BDF8" }}><Music size={11} /></span>}
                    </div>
                  </div>
                  <div className={slideFont?.className || ""} style={{ fontFamily: slideFont?.family, fontSize: "0.78rem", fontWeight: 600, lineHeight: 1.32, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", textShadow: tileTextColor === "#FFFFFF" ? "0 1px 6px rgba(0,0,0,0.8)" : "none" }}>
                    {preview || "(Empty Slide)"}
                  </div>
                </button>
              );
            })}
          </div>
        </main>

        <aside style={{ borderLeft: "1px solid rgba(255,255,255,0.09)", background: "rgba(11, 17, 32, 0.78)", padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.85rem", overflowY: "auto" }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", color: "#EF4444" }}>● Live Output</span>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                <button type="button" onClick={() => { setAutoLoopActive(false); setCurrentIdx((i: number) => Math.max(i - 1, 0)); }} disabled={currentIdx === 0} style={{ padding: "0.25rem 0.45rem", borderRadius: "0.4rem", background: "rgba(255,255,255,0.08)", color: "#fff", opacity: currentIdx === 0 ? 0.35 : 1 }}><ChevronLeft size={14} /></button>
                <button type="button" onClick={() => { setAutoLoopActive(false); setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1)); }} disabled={currentIdx === slides.length - 1} style={{ padding: "0.25rem 0.45rem", borderRadius: "0.4rem", background: "#2563EB", color: "#fff", opacity: currentIdx === slides.length - 1 ? 0.35 : 1 }}><ChevronRight size={14} /></button>
              </div>
            </div>

            <div
              className={!hasMedia && !isBroadcastMode && activeBgInfo.mode === "preset" ? activeBgInfo.preset.className : ""}
              style={{
                position: "relative",
                aspectRatio: "16 / 9",
                width: "100%",
                borderRadius: "0.75rem",
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.2)",
                backgroundColor:
                  outputMode === "chroma-green"
                    ? "#00FF00"
                    : outputMode === "lower-third"
                    ? "#090D16"
                    : activeBgInfo.mode === "pptx"
                    ? activeBgInfo.color
                    : activeBgInfo.mode === "preset" && !hasMedia
                    ? activeBgInfo.preset.bgColor || (activeBgInfo.preset.isLight ? "#FFFFFF" : "#020617")
                    : "#020617",
                color: !isBroadcastMode && activeBgInfo.mode === "preset" && activeBgInfo.preset.isLight && !hasMedia ? "#0F172A" : "#FFFFFF",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "0.75rem",
                textAlign: "center",
              }}
            >
              {!isBroadcastMode && activeBgInfo.mode === "custom" && <MediaBg url={activeBgInfo.url} uploadedKind={(activeBgInfo as any).kind || uploadedMediaKind} overlayDarkness={overlayDarkness} onImageError={() => setCustomMediaFailed(true)} />}
              {!isBroadcastMode && activeBgInfo.mode === "pptx" && activeBgInfo.url && <img src={activeBgInfo.url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
              {!isBroadcastMode && activeBgInfo.mode === "preset" && activeBgInfo.preset.type === "video" && <MotionCanvas mode={activeBgInfo.preset.id} />}

              {!isBlackout && !isCleared && (
                isBroadcastMode ? (
                  <div className={slideFont?.className || ""} style={{ fontFamily: slideFont?.family, position: "absolute", left: "0.5rem", right: "0.5rem", bottom: "0.5rem", zIndex: 10, padding: "0.45rem 0.65rem", borderRadius: "0.45rem", background: "rgba(9, 13, 22, 0.9)", border: "1px solid rgba(255,255,255,0.18)", color: "#fff", fontSize: "0.66rem", fontWeight: 600, lineHeight: 1.25, whiteSpace: "pre-line" }}>{lowerThirdPreview.main}</div>
                ) : Array.isArray(displayedSlide.elements) && displayedSlide.elements.length > 0 ? (
                  <div style={{ position: "absolute", inset: 0, zIndex: 10, opacity: fading ? 0 : 1, transition: "opacity 0.15s ease" }}>
                    {displayedSlide.elements.map((el: any) => (
                      <div key={el.id} style={{ position: "absolute", left: `${el.x}%`, top: `${el.y}%`, width: `${el.width}%`, transform: "translate(-50%, -50%)", fontFamily: el.fontFamily || slideFont?.family || "'Jost', sans-serif", fontSize: `${Math.max(8, (el.fontSize || 3) * 3.1)}px`, fontWeight: el.bold ? 700 : 500, color: el.color || "#fff", textAlign: el.align || "center", background: el.bgBox || "transparent", padding: el.bgBox ? "0.2em 0.45em" : "0", borderRadius: "0.3em", whiteSpace: "pre-line", lineHeight: 1.28, textShadow: hasMedia ? "0 1px 6px rgba(0,0,0,0.8)" : "none" }}>{el.text}</div>
                    ))}
                  </div>
                ) : (
                  <div className={slideFont?.className || ""} style={{ fontFamily: slideFont?.family, position: "relative", zIndex: 10, fontSize: fontSize === "large" ? "0.92rem" : "0.78rem", fontWeight: 600, whiteSpace: "pre-line", lineHeight: 1.35, opacity: fading ? 0 : 1, transition: "opacity 0.15s ease", textShadow: hasMedia ? "0 2px 10px rgba(0,0,0,0.75)" : "none" }}>
                    {displayedSlide.isCountdown ? `${displayedSlide.heading || "Countdown"}\n${mins}:${secs}` : displayedSlide.isTitleSlide ? displayedSlide.title : stripChordsFromText(displayedSlide.text || "") || displayedSlide.heading}
                  </div>
                )
              )}

              {!isBlackout && !isCleared && !isBroadcastMode && showCcliFooter && !displayedSlide.isCustomSlide && !displayedSlide.isCountdown && ccliMiniText && (
                <div style={{ position: "absolute", left: "0.5rem", right: "0.5rem", bottom: "0.3rem", zIndex: 12, fontSize: "0.46rem", opacity: 0.75, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textShadow: hasMedia ? "0 1px 4px rgba(0,0,0,0.85)" : "none", pointerEvents: "none" }}>
                  {ccliMiniText}
                </div>
              )}

              {!isBlackout && activeAlert.trim() && (
                <div style={{ position: "absolute", right: "0.45rem", bottom: "0.45rem", zIndex: 15, padding: "0.22rem 0.45rem", borderRadius: "0.35rem", background: "rgba(15,23,42,0.94)", border: "1px solid #F59E0B", color: "#FDE68A", fontSize: "0.52rem", fontWeight: 700, maxWidth: "70%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {activeAlert.trim()}
                </div>
              )}

              {isBlackout && <div style={{ position: "absolute", inset: 0, zIndex: 20, background: "#000", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.72rem", fontWeight: 700, color: "#EF4444" }}>BLACKOUT ACTIVE</div>}
            </div>
          </div>

          <div style={{ padding: "0.65rem 0.8rem", borderRadius: "0.7rem", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", color: "#64748B", marginBottom: "0.25rem" }}>Up Next</div>
            <div className={slideFont?.className || ""} style={{ fontFamily: slideFont?.family, fontSize: "0.8rem", color: "#CBD5E1", whiteSpace: "pre-line", lineHeight: 1.35, maxHeight: "3.9em", overflow: "hidden" }}>
              {displayedNextSlide ? (displayedNextSlide.isTitleSlide ? `Title: ${displayedNextSlide.title}` : stripChordsFromText(displayedNextSlide.text || "") || displayedNextSlide.heading || "Custom Slide") : "End of presentation"}
            </div>
          </div>

          <div style={{ padding: "0.65rem 0.8rem", borderRadius: "0.7rem", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", color: "#FBBF24", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Bell size={12} /> Nursery / Stage Alert
              </span>
              {activeAlert && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveAlert("");
                    setAlertInput("");
                  }}
                  style={{ fontSize: "0.68rem", fontWeight: 700, color: "#FCA5A5" }}
                >
                  Clear Alert
                </button>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (alertInput.trim()) setActiveAlert(alertInput.trim());
              }}
              style={{ display: "flex", gap: "0.35rem" }}
            >
              <input
                type="text"
                placeholder="e.g. Nursery #14 or Pastor up next"
                value={alertInput}
                onChange={(e) => setAlertInput(e.target.value)}
                style={{ padding: "0.32rem 0.55rem", fontSize: "0.74rem", borderRadius: "0.45rem", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)", color: "#FFFFFF" }}
              />
              <button
                type="submit"
                style={{ padding: "0.32rem 0.6rem", borderRadius: "0.45rem", fontSize: "0.72rem", fontWeight: 700, background: "#D97706", color: "#09090B", whiteSpace: "nowrap" }}
              >
                Send
              </button>
            </form>
          </div>

          <div style={{ padding: "0.65rem 0.8rem", borderRadius: "0.7rem", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", color: "#38BDF8", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Music size={12} /> Audio Deck
              </span>
              <label style={{ fontSize: "0.68rem", color: "#94A3B8", cursor: "pointer", textDecoration: "underline" }}>
                Load Audio
                <input
                  type="file"
                  accept="audio/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = URL.createObjectURL(f);
                    setAudioSrc(url);
                    setAudioTrackName(f.name);
                    setTimeout(() => {
                      audioRef.current?.play().then(() => setIsAudioPlaying(true)).catch(() => {});
                    }, 50);
                  }}
                />
              </label>
            </div>
            <div style={{ fontSize: "0.75rem", color: audioTrackName ? "#F8FAFC" : "#64748B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {audioTrackName || "No audio loaded (auto-plays slide audio)"}
            </div>
            {audioSrc && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <button
                  type="button"
                  onClick={() => {
                    if (!audioRef.current) return;
                    if (isAudioPlaying) {
                      audioRef.current.pause();
                      setIsAudioPlaying(false);
                    } else {
                      audioRef.current.play().then(() => setIsAudioPlaying(true));
                    }
                  }}
                  style={{ padding: "0.3rem 0.55rem", borderRadius: "0.4rem", background: "#2563EB", color: "#fff", display: "flex" }}
                >
                  {isAudioPlaying ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button
                  type="button"
                  onClick={handleFadeOutAudio}
                  style={{ padding: "0.28rem 0.5rem", borderRadius: "0.4rem", background: "rgba(255,255,255,0.08)", color: "#E2E8F0", fontSize: "0.7rem", fontWeight: 600 }}
                >
                  Fade Out
                </button>
                <button
                  type="button"
                  onClick={() => setAudioLoop((l) => !l)}
                  title="Loop Audio"
                  style={{ padding: "0.3rem", borderRadius: "0.4rem", background: audioLoop ? "rgba(56,189,248,0.2)" : "transparent", color: audioLoop ? "#38BDF8" : "#64748B" }}
                >
                  <Repeat size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextMute = !isMuted;
                    setIsMuted(nextMute);
                    if (audioRef.current) audioRef.current.volume = nextMute ? 0 : audioVolume;
                  }}
                  style={{ padding: "0.3rem", color: "#94A3B8" }}
                >
                  {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
              </div>
            )}
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", color: "#64748B", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Layers size={12} /> Live Background Override
              </span>
              {(liveBgOverride || liveCustomMedia) && (
                <button
                  type="button"
                  onClick={() => {
                    setLiveBgOverride("");
                    setLiveCustomMedia(null);
                  }}
                  style={{ fontSize: "0.68rem", color: "#38BDF8", fontWeight: 600 }}
                >
                  Reset
                </button>
              )}
            </div>

            <label
              style={{
                marginBottom: "0.45rem",
                padding: "0.45rem 0.65rem",
                borderRadius: "0.55rem",
                border: liveCustomMedia ? "1px solid #8B5CF6" : "1px dashed rgba(255,255,255,0.22)",
                background: liveCustomMedia ? "rgba(139,92,246,0.2)" : "rgba(255,255,255,0.04)",
                color: liveCustomMedia ? "#DDD6FE" : "#CBD5E1",
                fontSize: "0.73rem",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.4rem",
              }}
            >
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {liveCustomMedia ? `Custom: ${liveCustomMedia.name}` : "+ Upload Live Image / Video"}
              </span>
              <span style={{ fontSize: "0.66rem", padding: "0.12rem 0.42rem", borderRadius: "0.35rem", background: "rgba(255,255,255,0.1)", flexShrink: 0 }}>
                Browse
              </span>
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/ogg"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const kind = f.type.startsWith("video/") ? "video" : "image";
                  setLiveBgOverride("");
                  setLiveCustomMedia({
                    url: URL.createObjectURL(f),
                    kind,
                    name: f.name,
                  });
                  e.target.value = "";
                }}
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.35rem" }}>
              {videoPresets.map((p: any) => {
                const selected = !liveCustomMedia && liveBgOverride === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setLiveCustomMedia(null);
                      setLiveBgOverride(selected ? "" : p.id);
                    }}
                    style={{
                      padding: "0.4rem 0.55rem",
                      borderRadius: "0.5rem",
                      fontSize: "0.72rem",
                      fontWeight: 500,
                      textAlign: "left",
                      background: selected ? "rgba(37,99,235,0.28)" : "rgba(255,255,255,0.04)",
                      border: selected ? "1px solid #3B82F6" : "1px solid rgba(255,255,255,0.08)",
                      color: "#E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    <Film size={11} color="#60A5FA" style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(2, 6, 23, 0.72)",
            backdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "460px",
              width: "100%",
              borderRadius: "1.2rem",
              padding: "1.5rem",
              background: "rgba(15, 23, 42, 0.96)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
              color: "#F8FAFC",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div>
                <h3 className="font-display" style={{ fontSize: "1.15rem", fontWeight: 700 }}>Live Keyboard Shortcuts</h3>
                <p style={{ fontSize: "0.75rem", color: "#94A3B8" }}>Quick reference for Sunday soundbooth operators</p>
              </div>
              <button type="button" onClick={() => setShowShortcuts(false)} style={{ color: "#94A3B8", padding: "0.25rem" }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {[
                { keys: "Space  /  →", desc: "Next slide (auto-stops announcement loop)" },
                { keys: "←", desc: "Previous slide" },
                { keys: "1 – 9", desc: "Jump directly to Verse, Chorus, or Bridge pill" },
                { keys: "B", desc: "Toggle Blackout (all black screen)" },
                { keys: "C", desc: "Toggle Clear Text (keep motion background)" },
                { keys: "L", desc: "Toggle Lower-Thirds livestream layout" },
                { keys: "?", desc: "Open or close this shortcut cheat-sheet" },
                { keys: "Esc", desc: "Close popup or exit Live Mode" },
              ].map((row) => (
                <div
                  key={row.keys}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    padding: "0.5rem 0.7rem",
                    borderRadius: "0.65rem",
                    background: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(255, 255, 255, 0.07)",
                    fontSize: "0.8rem",
                  }}
                >
                  <span style={{ color: "#CBD5E1" }}>{row.desc}</span>
                  <kbd
                    style={{
                      padding: "0.2rem 0.55rem",
                      borderRadius: "0.4rem",
                      background: "rgba(37, 99, 235, 0.25)",
                      border: "1px solid rgba(96, 165, 250, 0.45)",
                      color: "#93C5FD",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.keys}
                  </kbd>
                </div>
              ))}
            </div>

            <div style={{ marginTop: "0.95rem", paddingTop: "0.85rem", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#6EE7B7", marginBottom: "0.45rem" }}>
                Stream Deck &amp; WebMIDI Foot-Pedal Triggers
              </div>
              <div style={{ fontSize: "0.74rem", color: "#94A3B8", lineHeight: 1.5 }}>
                <div><strong style={{ color: "#E2E8F0" }}>Next Slide:</strong> Note C3 (60) • Pedal CC 64 • PC 0</div>
                <div><strong style={{ color: "#E2E8F0" }}>Previous Slide:</strong> Note B2 (59) • Pedal CC 65 • PC 1</div>
                <div><strong style={{ color: "#E2E8F0" }}>Blackout / Clear:</strong> Note C#3 (61) / D3 (62) • CC 66 / 67</div>
                <div><strong style={{ color: "#E2E8F0" }}>Section Jump 1–9:</strong> Notes C2–G#2 (48–56)</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
