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
} from "lucide-react";
import { MotionCanvas } from "./MotionCanvas";
import { MediaBg, parseCustomMedia } from "./mediaHelper";
import { fetchBibleSlides } from "./bibleHelper";

export type OutputMode = "fullscreen" | "lower-third" | "chroma-green";

export function getPositionStyle(pos?: string): React.CSSProperties {
  switch (pos) {
    case "top":
      return {
        justifyContent: "flex-start",
        alignItems: "center",
        textAlign: "center",
        paddingTop: "4.5rem",
      };
    case "bottom-left":
      return {
        justifyContent: "flex-end",
        alignItems: "flex-start",
        textAlign: "left",
        paddingBottom: "4.5rem",
        paddingLeft: "3.5rem",
      };
    case "bottom-right":
      return {
        justifyContent: "flex-end",
        alignItems: "flex-end",
        textAlign: "right",
        paddingBottom: "4.5rem",
        paddingRight: "3.5rem",
      };
    default:
      return {
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
      };
  }
}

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


  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioTrackName, setAudioTrackName] = useState<string>("");
  const [audioSrc, setAudioSrc] = useState<string>("");
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioLoop, setAudioLoop] = useState<boolean>(true);
  const [audioVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);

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
  const displayedNextSlide = activeSlideOverride
    ? (quickSlides![quickIdx + 1] || slide)
    : nextSlide;

  async function handleQuickProject(e: React.FormEvent) {
    e.preventDefault();
    const q = quickInput.trim();
    if (!q) return;

    // Detect if input looks like a Bible reference (e.g. "John 3:16" or "Psalm 23")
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
        // Fallback to projecting raw text if book name wasn't matched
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


  useEffect(() => {
    const activeSlide = slides[currentIdx];
    if (activeSlide?.audioUrl) {
      if (audioSrc !== activeSlide.audioUrl) {
        setAudioSrc(activeSlide.audioUrl);
        setAudioTrackName(activeSlide.audioName || "Slide Audio Track");
        setAudioLoop(activeSlide.audioLoop !== false);
        setTimeout(() => {
          if (audioRef.current) {
            audioRef.current.volume = isMuted ? 0 : audioVolume;
            audioRef.current.play().then(() => setIsAudioPlaying(true)).catch(() => {});
          }
        }, 50);
      }
    }
  }, [currentIdx, slides]);

  useEffect(() => {
    if (!slide?.isCountdown) return;
    setSecondsLeft(slide.durationSeconds || 300);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [slide?.isCountdown, slide?.durationSeconds, visibleIdx]);

  function resolveSlideBg(targetSlide: any) {
    if (liveBgOverride) {
      const found = presets.find((p: any) => p.id === liveBgOverride);
      if (found) return { mode: "preset", preset: found };
    }
    if (
      targetSlide?.bgId === "pptx-original" &&
      (targetSlide.originalBgUrl || targetSlide.originalBgColor)
    ) {
      return {
        mode: "pptx",
        url: targetSlide.originalBgUrl,
        color: targetSlide.originalBgColor || "#0F172A",
      };
    }
    if (targetSlide?.bgId && targetSlide.bgId !== "pptx-original") {
      const found = presets.find((p: any) => p.id === targetSlide.bgId);
      if (found) return { mode: "preset", preset: found };
    }
    const trimmed = (customMediaUrl || "").trim();
    if (trimmed.length > 0 && !customMediaFailed) {
      return { mode: "custom", url: trimmed };
    }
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

  function extractPlainLowerThirdText(targetSlide: any): { main: string; sub: string } {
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
      main: targetSlide.text || "",
      sub: targetSlide.title || "",
    };
  }

  function renderSlideInnerHtml(targetSlide: any, shadow: string, mode: OutputMode) {
    if (!targetSlide) return "";

    if (mode === "lower-third" || mode === "chroma-green") {
      const { main, sub } = extractPlainLowerThirdText(targetSlide);
      const escMain = main.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const escSub = sub.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
    const sz =
      fontSize === "large"
        ? "clamp(2rem,4.5vw,3.85rem)"
        : "clamp(1.5rem,3.2vw,2.75rem)";
    return `<p style="font-size:${sz};font-weight:600;line-height:1.42;white-space:pre-line;max-width:68rem;margin:0;text-shadow:${shadow}">${
      targetSlide.text || ""
    }</p>`;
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

    const parsedMedia =
      isBroadcast
        ? { kind: "none" as const, src: "" }
        : bgInfo.mode === "custom"
        ? parseCustomMedia(bgInfo.url, uploadedMediaKind)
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
    const mediaKey = `${parsedMedia.src}-${isBlackout}-${bgInfo.mode}-${outputMode}`;
    if (mediaLayer && mediaLayer.getAttribute("data-src") !== mediaKey) {
      mediaLayer.setAttribute("data-src", mediaKey);
      mediaLayer.innerHTML = mediaHtml;
    }
    if (textLayer) {
      textLayer.className = slideFont.className || "";
      textLayer.style.cssText = `position:relative;z-index:10;display:flex;flex-direction:column;width:100%;height:100%;box-sizing:border-box;padding:3rem;${posCss}`;
      textLayer.innerHTML = contentHtml;
    }
  }

  useEffect(() => {
    syncToPopup(popupRef.current);
  });

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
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

  function openProjectorWindow() {
    const win = window.open(
      "",
      "WorshipSlidesProjector",
      "width=1280,height=720"
    );
    if (!win) {
      alert("Pop-up blocked! Please allow pop-ups, then click 2nd Screen again.");
      return;
    }

    const stylesHtml = Array.from(
      document.querySelectorAll('style, link[rel="stylesheet"]')
    )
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
      var stars = Array.from({length: 140}, function() {
        return {x: Math.random()*w, y: Math.random()*h, r: 1+Math.random()*2, s: 0.2+Math.random()*0.3, p: Math.random()*6.28};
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
          if (mode === 'rain') {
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
          } else if (mode === 'stars') {
            var sg = ctx.createRadialGradient(w*0.5,h*0.2,10,w*0.5,h*0.5,w);
            sg.addColorStop(0,'#0F172A'); sg.addColorStop(1,'#020617');
            ctx.fillStyle = sg; ctx.fillRect(0,0,w,h);
            stars.forEach(function(s){
              var tw = 0.35+0.65*Math.abs(Math.sin(tick+s.p));
              ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,6.28);
              ctx.fillStyle='rgba(248,250,252,'+tw+')'; ctx.fill();
              s.y -= s.s*0.4; if(s.y<0) s.y=h;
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
          } else if (mode === 'dust') {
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
          } else {
            var wg = ctx.createLinearGradient(0,0,0,h);
            wg.addColorStop(0,'#082F49'); wg.addColorStop(1,'#020617');
            ctx.fillStyle = wg; ctx.fillRect(0,0,w,h);
            for(var k=0;k<4;k++){
              ctx.beginPath(); ctx.moveTo(0,h);
              for(var x=0;x<=w;x+=25){ ctx.lineTo(x, h*(0.55+k*0.1)+Math.sin(x*0.004+tick+k)*24); }
              ctx.lineTo(w,h); ctx.fillStyle='rgba(56,189,248,'+(0.06+k*0.03)+')'; ctx.fill();
            }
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
    if (!last || last.title !== groupName) {
      sections.push({ title: groupName, startIdx: idx, count: 1 });
    } else {
      last.count += 1;
    }
  });

  const videoPresets = presets.filter((p: any) => p.type === "video");
  const lowerThirdPreview = extractPlainLowerThirdText(displayedSlide);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#060911",
        color: "#F8FAFC",
        userSelect: "none",
      }}
    >
      <audio
        ref={audioRef}
        src={audioSrc || undefined}
        loop={audioLoop}
        onEnded={() => setIsAudioPlaying(false)}
      />

      {/* TOP MASTER TOOLBAR */}
      <header
        style={{
          height: "56px",
          padding: "0 1.15rem",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          background: "rgba(15, 23, 42, 0.72)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span
            className="font-display"
            style={{ fontWeight: 700, fontSize: "1rem", color: "#fff" }}
          >
            Live Control Deck
          </span>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              padding: "0.22rem 0.65rem",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#CBD5E1",
            }}
          >
            Slide {currentIdx + 1} of {slides.length}
                    {/* SPONTANEOUS QUICK-BIBLE / QUICK-TEXT LIVE BAR */}
        <form
          onSubmit={handleQuickProject}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.35rem",
            flex: "1 1 240px",
            maxWidth: "370px",
          }}
        >
          <input
            type="text"
            placeholder="Instant Bible (e.g. Psalm 23) or text..."
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            style={{
              padding: "0.35rem 0.7rem",
              fontSize: "0.78rem",
              borderRadius: "0.55rem",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#FFFFFF",
            }}
          />
          <button
            type="submit"
            disabled={quickLoading}
            style={{
              padding: "0.36rem 0.65rem",
              borderRadius: "0.55rem",
              fontSize: "0.75rem",
              fontWeight: 700,
              background: "#2563EB",
              color: "#FFFFFF",
              whiteSpace: "nowrap",
            }}
          >
            {quickLoading ? "..." : "Flash"}
          </button>

          {quickSlides && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
              {quickSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setQuickIdx((i) => Math.max(0, i - 1))}
                    disabled={quickIdx === 0}
                    style={{
                      padding: "0.28rem",
                      borderRadius: "0.4rem",
                      background: "rgba(255,255,255,0.1)",
                      color: "#fff",
                      opacity: quickIdx === 0 ? 0.35 : 1,
                    }}
                  >
                    <ChevronLeft size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickIdx((i) => Math.min(quickSlides.length - 1, i + 1))}
                    disabled={quickIdx === quickSlides.length - 1}
                    style={{
                      padding: "0.28rem",
                      borderRadius: "0.4rem",
                      background: "rgba(255,255,255,0.1)",
                      color: "#fff",
                      opacity: quickIdx === quickSlides.length - 1 ? 0.35 : 1,
                    }}
                  >
                    <ChevronRight size={13} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setQuickSlides(null);
                  setQuickInput("");
                }}
                style={{
                  padding: "0.34rem 0.6rem",
                  borderRadius: "0.55rem",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  background: "#F59E0B",
                  color: "#09090B",
                  whiteSpace: "nowrap",
                }}
              >
                Resume Setlist
              </button>
            </div>
          )}
        </form>

          </span>
        </div>

        {/* LIVESTREAM / OUTPUT MODE SWITCHER + MASTER CONTROLS */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0.2rem",
              borderRadius: "0.6rem",
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.1)",
              gap: "0.2rem",
            }}
          >
            <button
              onClick={() => setOutputMode("fullscreen")}
              style={{
                padding: "0.28rem 0.6rem",
                borderRadius: "0.45rem",
                fontSize: "0.74rem",
                fontWeight: 600,
                background: outputMode === "fullscreen" ? "#2563EB" : "transparent",
                color: outputMode === "fullscreen" ? "#FFFFFF" : "#94A3B8",
              }}
            >
              Full Screen
            </button>
            <button
              onClick={() => setOutputMode("lower-third")}
              title="Broadcast Lower-Thirds Bar (Shortcut: L)"
              style={{
                padding: "0.28rem 0.6rem",
                borderRadius: "0.45rem",
                fontSize: "0.74rem",
                fontWeight: 600,
                background: outputMode === "lower-third" ? "#8B5CF6" : "transparent",
                color: outputMode === "lower-third" ? "#FFFFFF" : "#94A3B8",
                display: "flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <Tv size={12} /> Lower-Third
            </button>
            <button
              onClick={() => setOutputMode("chroma-green")}
              title="OBS / vMix Pure Chroma Green Key (#00FF00)"
              style={{
                padding: "0.28rem 0.6rem",
                borderRadius: "0.45rem",
                fontSize: "0.74rem",
                fontWeight: 700,
                background: outputMode === "chroma-green" ? "#16A34A" : "transparent",
                color: outputMode === "chroma-green" ? "#FFFFFF" : "#4ADE80",
              }}
            >
              OBS Chroma
            </button>
          </div>

          <button
            onClick={() => setIsCleared((c) => !c)}
            style={{
              padding: "0.42rem 0.8rem",
              borderRadius: "0.6rem",
              fontSize: "0.78rem",
              fontWeight: 600,
              background: isCleared ? "#F59E0B" : "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: isCleared ? "#09090B" : "#F8FAFC",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <EyeOff size={14} /> Clear (C)
          </button>

          <button
            onClick={() => setIsBlackout((b) => !b)}
            style={{
              padding: "0.42rem 0.8rem",
              borderRadius: "0.6rem",
              fontSize: "0.78rem",
              fontWeight: 600,
              background: isBlackout ? "#EF4444" : "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <Square size={13} fill="currentColor" /> Blackout (B)
          </button>

          <button
            onClick={openProjectorWindow}
            style={{
              padding: "0.42rem 0.9rem",
              borderRadius: "0.6rem",
              fontSize: "0.78rem",
              fontWeight: 700,
              background: projectorConnected ? "#16A34A" : "#2563EB",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <ExternalLink size={13} />
            {projectorConnected ? "Projector Live" : "Open 2nd Screen"}
          </button>

          <button
            onClick={onClose}
            title="Exit Live Mode (Esc)"
            style={{
              padding: "0.42rem 0.7rem",
              borderRadius: "0.6rem",
              background: "rgba(239,68,68,0.16)",
              border: "1px solid rgba(239,68,68,0.28)",
              color: "#FCA5A5",
              fontSize: "0.78rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
            }}
          >
            <X size={15} /> Exit
          </button>
        </div>
      </header>

      {/* 3-COLUMN PROPRESENTER WORKSPACE */}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "230px 1fr 350px",
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {/* COLUMN 1: SERVICE ORDER / JUMP SECTIONS */}
        <aside
          style={{
            borderRight: "1px solid rgba(255,255,255,0.09)",
            background: "rgba(11, 17, 32, 0.75)",
            backdropFilter: "blur(20px)",
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            padding: "0.85rem",
            gap: "0.4rem",
          }}
        >
          <div
            style={{
              fontSize: "0.7rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#64748B",
              padding: "0.2rem 0.4rem",
            }}
          >
            Service Order ({sections.length})
          </div>

          {sections.map((sec, i) => {
            const isActiveSection =
              currentIdx >= sec.startIdx &&
              currentIdx < sec.startIdx + sec.count;
            return (
              <button
                key={i}
                onClick={() => setCurrentIdx(sec.startIdx)}
                style={{
                  padding: "0.6rem 0.75rem",
                  borderRadius: "0.65rem",
                  textAlign: "left",
                  background: isActiveSection
                    ? "rgba(37,99,235,0.24)"
                    : "rgba(255,255,255,0.03)",
                  border: isActiveSection
                    ? "1px solid rgba(96,165,250,0.48)"
                    : "1px solid rgba(255,255,255,0.05)",
                  color: isActiveSection ? "#FFFFFF" : "#CBD5E1",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {sec.title}
                </span>
                <span
                  style={{
                    fontSize: "0.68rem",
                    padding: "0.1rem 0.45rem",
                    borderRadius: "999px",
                    background: "rgba(255,255,255,0.08)",
                    color: "#94A3B8",
                    flexShrink: 0,
                  }}
                >
                  {sec.count}
                </span>
              </button>
            );
          })}
        </aside>

        {/* COLUMN 2: COLOR-CODED SLIDE GRID */}
        <main
          style={{
            overflowY: "auto",
            padding: "1.1rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))",
              gap: "0.8rem",
            }}
          >
            {slides.map((s: any, idx: number) => {
              const active = idx === currentIdx;
              const badgeColor = s.isTitleSlide
                ? "#3B82F6"
                : s.isCountdown
                ? "#F59E0B"
                : s.isCustomSlide
                ? "#8B5CF6"
                : "#10B981";
              const badgeLabel = s.isTitleSlide
                ? "Title"
                : s.isCountdown
                ? "Timer"
                : s.isCustomSlide
                ? "Custom"
                : `Slide ${idx + 1}`;

              const bodyPreview =
                Array.isArray(s.elements) && s.elements.length > 0
                  ? s.elements.map((el: any) => el.text).filter(Boolean).join(" • ")
                  : s.isTitleSlide
                  ? s.title
                  : s.isCustomSlide
                  ? s.heading || s.text
                  : s.text;

              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIdx(idx)}
                  style={{
                    position: "relative",
                    aspectRatio: "16 / 9",
                    borderRadius: "0.8rem",
                    overflow: "hidden",
                    border: active
                      ? "2px solid #60A5FA"
                      : "1px solid rgba(255,255,255,0.12)",
                    background: s.originalBgUrl
                      ? `url(${s.originalBgUrl}) center/cover`
                      : s.originalBgColor || "rgba(30, 41, 59, 0.7)",
                    boxShadow: active
                      ? "0 0 0 3px rgba(59,130,246,0.35), 0 8px 20px rgba(0,0,0,0.4)"
                      : "0 4px 12px rgba(0,0,0,0.2)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "0.6rem",
                    textAlign: "left",
                    color: "#FFFFFF",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      width: "100%",
                      zIndex: 2,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.65rem",
                        fontWeight: 700,
                        padding: "0.14rem 0.48rem",
                        borderRadius: "0.38rem",
                        background: badgeColor,
                        color: "#FFFFFF",
                      }}
                    >
                      {badgeLabel}
                    </span>
                    {s.audioUrl && (
                      <span
                        title={`Audio: ${s.audioName || "Attached"}`}
                        style={{
                          padding: "0.15rem 0.35rem",
                          borderRadius: "0.35rem",
                          background: "rgba(0,0,0,0.65)",
                          color: "#38BDF8",
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <Music size={11} />
                      </span>
                    )}
                  </div>

                  <div
                    className={slideFont?.className || ""}
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      lineHeight: 1.32,
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      textShadow: "0 1px 6px rgba(0,0,0,0.8)",
                      zIndex: 2,
                    }}
                  >
                    {bodyPreview || "(Empty Slide)"}
                  </div>
                </button>
              );
            })}
          </div>
        </main>

        {/* COLUMN 3: LIVE CONFIDENCE MONITOR + NEXT SLIDE + AUDIO + BACKGROUNDS */}
        <aside
          style={{
            borderLeft: "1px solid rgba(255,255,255,0.09)",
            background: "rgba(11, 17, 32, 0.78)",
            backdropFilter: "blur(20px)",
            padding: "0.9rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
            overflowY: "auto",
          }}
        >
          {/* 1. LIVE OUTPUT MONITOR */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.4rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "#EF4444",
                }}
              >
                ● Live Output ({outputMode === "chroma-green" ? "OBS Chroma" : outputMode === "lower-third" ? "Lower-Third" : "Full"})
              </span>
              <div style={{ display: "flex", gap: "0.3rem" }}>
                <button
                  onClick={() => setCurrentIdx((i: number) => Math.max(i - 1, 0))}
                  disabled={currentIdx === 0}
                  style={{
                    padding: "0.25rem 0.45rem",
                    borderRadius: "0.4rem",
                    background: "rgba(255,255,255,0.08)",
                    color: "#fff",
                    opacity: currentIdx === 0 ? 0.35 : 1,
                  }}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() =>
                    setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1))
                  }
                  disabled={currentIdx === slides.length - 1}
                  style={{
                    padding: "0.25rem 0.45rem",
                    borderRadius: "0.4rem",
                    background: "#2563EB",
                    color: "#fff",
                    opacity: currentIdx === slides.length - 1 ? 0.35 : 1,
                  }}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div
              className={
                !hasMedia && !isBroadcastMode && activeBgInfo.mode === "preset"
                  ? activeBgInfo.preset.className
                  : ""
              }
              style={{
                position: "relative",
                aspectRatio: "16 / 9",
                width: "100%",
                borderRadius: "0.75rem",
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.2)",
                boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                backgroundColor:
                  outputMode === "chroma-green"
                    ? "#00FF00"
                    : outputMode === "lower-third"
                    ? "#090D16"
                    : activeBgInfo.mode === "pptx"
                    ? activeBgInfo.color
                    : "#020617",
                color:
                  !isBroadcastMode &&
                  activeBgInfo.mode === "preset" &&
                  activeBgInfo.preset.isLight &&
                  !hasMedia
                    ? "#0F172A"
                    : "#FFFFFF",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "0.75rem",
                textAlign: "center",
              }}
            >
              {!isBroadcastMode && activeBgInfo.mode === "custom" && (
                <MediaBg
                  url={activeBgInfo.url}
                  uploadedKind={uploadedMediaKind}
                  overlayDarkness={overlayDarkness}
                  onImageError={() => setCustomMediaFailed(true)}
                />
              )}
              {!isBroadcastMode && activeBgInfo.mode === "pptx" && activeBgInfo.url && (
                <img
                  src={activeBgInfo.url}
                  alt=""
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              )}
              {!isBroadcastMode &&
                activeBgInfo.mode === "preset" &&
                activeBgInfo.preset.type === "video" && (
                  <MotionCanvas mode={activeBgInfo.preset.id} />
                )}

                {!isBlackout && !isCleared && (
                isBroadcastMode ? (
                  <div
                    className={slideFont?.className || ""}
                    style={{
                      position: "absolute",
                      left: "0.5rem",
                      right: "0.5rem",
                      bottom: "0.5rem",
                      zIndex: 10,
                      padding: "0.45rem 0.65rem",
                      borderRadius: "0.45rem",
                      background: "rgba(9, 13, 22, 0.9)",
                      border: "1px solid rgba(255,255,255,0.18)",
                      color: "#FFFFFF",
                      fontSize: "0.66rem",
                      fontWeight: 600,
                      lineHeight: 1.25,
                      whiteSpace: "pre-line",
                    }}
                  >
                    {lowerThirdPreview.main}
                  </div>
                ) : Array.isArray(displayedSlide.elements) && displayedSlide.elements.length > 0 ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      zIndex: 10,
                      opacity: fading ? 0 : 1,
                      transition: "opacity 0.15s ease",
                    }}
                  >
                    {displayedSlide.elements.map((el: any) => (
                      <div
                        key={el.id}
                        style={{
                          position: "absolute",
                          left: `${el.x}%`,
                          top: `${el.y}%`,
                          width: `${el.width}%`,
                          transform: "translate(-50%, -50%)",
                          fontFamily: el.fontFamily || slideFont?.family || "'Jost', sans-serif",
                          fontSize: `${Math.max(8, (el.fontSize || 3) * 3.1)}px`,
                          fontWeight: el.bold ? 700 : 500,
                          color: el.color || "#FFFFFF",
                          textAlign: el.align || "center",
                          background: el.bgBox || "transparent",
                          padding: el.bgBox ? "0.2em 0.45em" : "0",
                          borderRadius: "0.3em",
                          whiteSpace: "pre-line",
                          lineHeight: 1.28,
                          textShadow: hasMedia ? "0 1px 6px rgba(0,0,0,0.8)" : "none",
                        }}
                      >
                        {el.text}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={slideFont?.className || ""}
                    style={{
                      position: "relative",
                      zIndex: 10,
                      fontSize: fontSize === "large" ? "0.92rem" : "0.78rem",
                      fontWeight: 600,
                      whiteSpace: "pre-line",
                      lineHeight: 1.35,
                      opacity: fading ? 0 : 1,
                      transition: "opacity 0.15s ease",
                      textShadow: hasMedia ? "0 2px 10px rgba(0,0,0,0.75)" : "none",
                    }}
                  >
                    {displayedSlide.isCountdown
                      ? `${displayedSlide.heading || "Countdown"}\n${mins}:${secs}`
                      : displayedSlide.isTitleSlide
                      ? displayedSlide.title
                      : displayedSlide.text || displayedSlide.heading}
                  </div>
                )
              )}

              {isBlackout && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 20,
                    background: "#000",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#EF4444",
                  }}
                >
                  BLACKOUT ACTIVE
                </div>
              )}
            </div>
          </div>

          {/* 2. NEXT SLIDE PREVIEW */}
          <div
            style={{
              padding: "0.65rem 0.8rem",
              borderRadius: "0.7rem",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div
              style={{
                fontSize: "0.68rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "#64748B",
                marginBottom: "0.25rem",
              }}
            >
              Up Next
            </div>
            <div
              className={slideFont?.className || ""}
              style={{
                fontSize: "0.8rem",
                color: "#CBD5E1",
                whiteSpace: "pre-line",
                lineHeight: 1.35,
                maxHeight: "3.9em",
                overflow: "hidden",
              }}
            >
                           {displayedNextSlide
                ? displayedNextSlide.isTitleSlide
                  ? `Title: ${displayedNextSlide.title}`
                  : displayedNextSlide.text || displayedNextSlide.heading || "Custom Slide"
                : "End of presentation"}

            </div>
          </div>

          {/* 3. INDEPENDENT AUDIO DECK */}
          <div
            style={{
              padding: "0.65rem 0.8rem",
              borderRadius: "0.7rem",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              display: "flex",
              flexDirection: "column",
              gap: "0.45rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#38BDF8",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                }}
              >
                <Music size={12} /> Audio Deck
              </span>
              <label
                style={{
                  fontSize: "0.68rem",
                  color: "#94A3B8",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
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
                      audioRef.current
                        ?.play()
                        .then(() => setIsAudioPlaying(true))
                        .catch(() => {});
                    }, 50);
                  }}
                />
              </label>
            </div>

            <div
              style={{
                fontSize: "0.75rem",
                color: audioTrackName ? "#F8FAFC" : "#64748B",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {audioTrackName || "No audio loaded (auto-plays slide audio)"}
            </div>

            {audioSrc && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <button
                  onClick={() => {
                    if (!audioRef.current) return;
                    if (isAudioPlaying) {
                      audioRef.current.pause();
                      setIsAudioPlaying(false);
                    } else {
                      audioRef.current.play().then(() => setIsAudioPlaying(true));
                    }
                  }}
                  style={{
                    padding: "0.3rem 0.55rem",
                    borderRadius: "0.4rem",
                    background: "#2563EB",
                    color: "#fff",
                    display: "flex",
                  }}
                >
                  {isAudioPlaying ? <Pause size={13} /> : <Play size={13} />}
                </button>

                <button
                  onClick={handleFadeOutAudio}
                  style={{
                    padding: "0.28rem 0.5rem",
                    borderRadius: "0.4rem",
                    background: "rgba(255,255,255,0.08)",
                    color: "#E2E8F0",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                  }}
                >
                  Fade Out
                </button>

                <button
                  onClick={() => setAudioLoop((l) => !l)}
                  title="Loop Audio"
                  style={{
                    padding: "0.3rem",
                    borderRadius: "0.4rem",
                    background: audioLoop ? "rgba(56,189,248,0.2)" : "transparent",
                    color: audioLoop ? "#38BDF8" : "#64748B",
                  }}
                >
                  <Repeat size={13} />
                </button>

                <button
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

          {/* 4. QUICK LIVE BACKGROUND SWITCHER */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.35rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#64748B",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                }}
              >
                <Layers size={12} /> Live Background Override
              </span>
              {liveBgOverride && (
                <button
                  onClick={() => setLiveBgOverride("")}
                  style={{ fontSize: "0.68rem", color: "#38BDF8" }}
                >
                  Reset
                </button>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "0.35rem",
              }}
            >
              {videoPresets.map((p: any) => {
                const selected = liveBgOverride === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setLiveBgOverride(selected ? "" : p.id)}
                    style={{
                      padding: "0.4rem 0.55rem",
                      borderRadius: "0.5rem",
                      fontSize: "0.72rem",
                      fontWeight: 500,
                      textAlign: "left",
                      background: selected
                        ? "rgba(37,99,235,0.28)"
                        : "rgba(255,255,255,0.04)",
                      border: selected
                        ? "1px solid #3B82F6"
                        : "1px solid rgba(255,255,255,0.08)",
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
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.name}
                    </span>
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
