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
