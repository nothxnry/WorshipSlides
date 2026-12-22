import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  EyeOff,
  Square,
  ExternalLink,
  List,
} from "lucide-react";
import { MotionCanvas } from "./MotionCanvas";

export function getPositionStyle(pos?: string): React.CSSProperties {
  switch (pos) {
    case "top":
      return {
        justifyContent: "flex-start",
        alignItems: "center",
        textAlign: "center",
        paddingTop: "5rem",
      };
    case "bottom-left":
      return {
        justifyContent: "flex-end",
        alignItems: "flex-start",
        textAlign: "left",
        paddingBottom: "5.5rem",
        paddingLeft: "4rem",
      };
    case "bottom-right":
      return {
        justifyContent: "flex-end",
        alignItems: "flex-end",
        textAlign: "right",
        paddingBottom: "5.5rem",
        paddingRight: "4rem",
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
  const [showJumpStrip, setShowJumpStrip] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const [projectorConnected, setProjectorConnected] = useState(false);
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
    }, 180);
    return () => clearTimeout(t);
  }, [currentIdx, fadeEnabled]);

  const slide = slides[visibleIdx] || slides[0];

  useEffect(() => {
    if (!slide?.isCountdown) return;
    setSecondsLeft(slide.durationSeconds || 300);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [slide?.isCountdown, slide?.durationSeconds, visibleIdx]);

  const overrideBg = slide?.bgId
    ? presets.find((p: any) => p.id === slide.bgId)
    : null;
  const activeBg = overrideBg || defaultBg;
  const trimmedCustomUrl = (customMediaUrl || "").trim();
  const useCustomMedia =
    !overrideBg && trimmedCustomUrl.length > 0 && !customMediaFailed;
  const cleanUrlLower = trimmedCustomUrl.split("?")[0].toLowerCase();
  const isCustomVideo =
    cleanUrlLower.endsWith(".mp4") ||
    cleanUrlLower.endsWith(".webm") ||
    cleanUrlLower.endsWith(".ogg");

  const isMotion = useCustomMedia ? isCustomVideo : activeBg.type === "video";
  const isImage = useCustomMedia && !isCustomVideo;
  const hasMedia = isMotion || isImage;

  const mins = ("0" + Math.floor(secondsLeft / 60)).slice(-2);
  const secs = ("0" + (secondsLeft % 60)).slice(-2);

  function syncToPopup(targetWin: Window | null) {
    if (!targetWin || targetWin.closed) {
      setProjectorConnected(false);
      return;
    }

    const doc = targetWin.document;
    const root = doc.getElementById("ws-proj-root");
    if (!root) return;

    const liveSlide = slides[currentIdx] || slides[0];
    const liveOverrideBg = liveSlide?.bgId
      ? presets.find((p: any) => p.id === liveSlide.bgId)
      : null;
    const liveBg = liveOverrideBg || defaultBg;
    const liveUseCustom =
      !liveOverrideBg && trimmedCustomUrl.length > 0 && !customMediaFailed;
    const liveIsMotion = liveUseCustom
      ? isCustomVideo
      : liveBg.type === "video";
    const liveIsImage = liveUseCustom && !isCustomVideo;
    const liveHasMedia = liveIsMotion || liveIsImage;

    const textColor = liveBg.isLight && !liveHasMedia ? "#0F172A" : "#FFFFFF";
    const shadow = liveHasMedia ? "0 4px 24px rgba(0,0,0,0.6)" : "none";

    const posCss =
      liveSlide.position === "top"
        ? "justify-content:flex-start;align-items:center;text-align:center;padding-top:5rem;"
        : liveSlide.position === "bottom-left"
        ? "justify-content:flex-end;align-items:flex-start;text-align:left;padding-bottom:4rem;padding-left:4rem;"
        : liveSlide.position === "bottom-right"
        ? "justify-content:flex-end;align-items:flex-end;text-align:right;padding-bottom:4rem;padding-right:4rem;"
        : "justify-content:center;align-items:center;text-align:center;";

    let contentHtml = "";
    if (!isBlackout && !isCleared) {
      if (liveSlide.isCountdown) {
        contentHtml = `
          <div style="font-size:clamp(1.5rem,3vw,2.5rem);font-weight:600;opacity:0.85;margin-bottom:0.5rem;text-shadow:${shadow}">${
          liveSlide.heading || "Service Begins In"
        }</div>
          <div style="font-size:clamp(4.5rem,12vw,9rem);font-weight:700;letter-spacing:0.04em;line-height:1;text-shadow:${shadow}">${mins}:${secs}</div>
        `;
      } else if (liveSlide.isTitleSlide) {
        contentHtml = `
          <h1 style="font-size:clamp(2.75rem,6.5vw,5rem);font-weight:700;margin:0;text-shadow:${shadow}">${
          liveSlide.title || ""
        }</h1>
          ${
            liveSlide.subtitle
              ? `<p style="margin-top:0.75rem;font-size:1.65rem;opacity:0.85">${liveSlide.subtitle}</p>`
              : ""
          }
        `;
      } else if (liveSlide.isCustomSlide) {
        contentHtml = `
          ${
            liveSlide.heading
              ? `<h2 style="font-size:clamp(2.25rem,5vw,4rem);font-weight:700;margin:0 0 1rem;text-shadow:${shadow}">${liveSlide.heading}</h2>`
              : ""
          }
          ${
            liveSlide.text
              ? `<p style="font-size:clamp(1.4rem,3.2vw,2.5rem);line-height:1.45;white-space:pre-line;margin:0;opacity:0.92;text-shadow:${shadow}">${liveSlide.text}</p>`
              : ""
          }
        `;
      } else {
        const sz =
          fontSize === "large"
            ? "clamp(2rem,4.5vw,3.85rem)"
            : "clamp(1.5rem,3.2vw,2.75rem)";
        contentHtml = `<p style="font-size:${sz};font-weight:600;line-height:1.42;white-space:pre-line;max-width:68rem;margin:0;text-shadow:${shadow}">${
          liveSlide.text || ""
        }</p>`;
      }
    }

    const mediaHtml = liveIsImage
      ? `<img src="${trimmedCustomUrl}" style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0" /><div style="position:fixed;inset:0;background:#000;opacity:${
          overlayDarkness / 100
        };z-index:1"></div>`
      : liveUseCustom && isCustomVideo
      ? `<video src="${trimmedCustomUrl}" autoplay loop muted playsinline style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0"></video><div style="position:fixed;inset:0;background:#000;opacity:${
          overlayDarkness / 100
        };z-index:1"></div>`
      : "";

    root.className = !isBlackout && !liveHasMedia ? liveBg.className || "" : "";
    root.style.backgroundColor = isBlackout ? "#000000" : "#020617";
    root.style.color = textColor;

    (targetWin as any).__wsMotionMode =
      !isBlackout && !liveUseCustom && liveBg.type === "video"
        ? liveBg.id
        : "none";

    const textLayer = doc.getElementById("ws-proj-text");
    const mediaLayer = doc.getElementById("ws-proj-media");
    if (mediaLayer) mediaLayer.innerHTML = isBlackout ? "" : mediaHtml;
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
      } else if (e.key.toLowerCase() === "g") {
        setShowJumpStrip((g) => !g);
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
      alert(
        "Pop-up blocked! Please allow pop-ups for this site in your browser address bar, then click 2nd Screen again."
      );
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

      var mist = Array.from({length: 420}, function() {
        return {x: Math.random()*w, y: Math.random()*h, r: 0.5+Math.random()*1.1, a: 0.08+Math.random()*0.16};
      });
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

            mist.forEach(function(m){
              ctx.beginPath(); ctx.arc(m.x,m.y,m.r,0,6.28);
              ctx.fillStyle='rgba(224,242,254,'+m.a+')'; ctx.fill();
            });

            rainStreaks.forEach(function(st){
              var tailX = st.x + st.len * 0.08;
              var tailY = st.y - st.len;
              var grad = ctx.createLinearGradient(tailX, tailY, st.x, st.y);
              grad.addColorStop(0, 'rgba(224,242,254,0)');
              grad.addColorStop(1, 'rgba(224,242,254,' + st.alpha + ')');
              ctx.beginPath();
              ctx.moveTo(tailX, tailY);
              ctx.lineTo(st.x, st.y);
              ctx.strokeStyle = grad;
              ctx.lineWidth = st.width;
              ctx.stroke();
              st.y += st.speed;
              st.x -= st.speed * 0.08;
              if (st.y - st.len > h) { st.y = -10; st.x = Math.random() * (w + 100); }
            });

            glassRivulets.forEach(function(rv){
              var topY = rv.y - rv.tail;
              var trailGrad = ctx.createLinearGradient(rv.x, topY, rv.x, rv.y);
              trailGrad.addColorStop(0, 'rgba(186,230,253,0)');
              trailGrad.addColorStop(1, 'rgba(186,230,253,0.26)');
              ctx.beginPath();
              ctx.moveTo(rv.x, topY);
              ctx.lineTo(rv.x, rv.y);
              ctx.strokeStyle = trailGrad;
              ctx.lineWidth = rv.r * 1.1;
              ctx.stroke();
              ctx.beginPath();
              ctx.ellipse(rv.x, rv.y, rv.r * 0.85, rv.r * 1.25, 0, 0, 6.28);
              ctx.fillStyle = 'rgba(224,242,254,0.42)';
              ctx.fill();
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

  return (
    <div
      className={!hasMedia ? activeBg.className : ""}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        userSelect: "none",
        backgroundColor: "#020617",
        color: hasMedia ? "#FFFFFF" : activeBg.isLight ? "#0F172A" : "#FFFFFF",
      }}
    >
      {useCustomMedia && isCustomVideo && (
        <>
          <video
            key={trimmedCustomUrl}
            src={trimmedCustomUrl}
            autoPlay
            loop
            muted
            playsInline
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "#000",
              opacity: overlayDarkness / 100,
            }}
          />
        </>
      )}

      {!useCustomMedia && activeBg.type === "video" && (
        <MotionCanvas mode={activeBg.id} />
      )}

      {isImage && (
        <>
          <img
            src={trimmedCustomUrl}
            alt=""
            onError={() => setCustomMediaFailed(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "#000",
              opacity: overlayDarkness / 100,
            }}
          />
        </>
      )}

      <div
        style={{
          position: "relative",
          zIndex: 25,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "1rem 1.5rem",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        <span
          style={{
            fontSize: "0.85rem",
            opacity: 0.85,
            fontWeight: 600,
            background: "rgba(0,0,0,0.45)",
            padding: "0.4rem 0.85rem",
            borderRadius: "999px",
            color: "#fff",
          }}
        >
          {slide.title} • {currentIdx + 1} / {slides.length}
        </span>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={() => setIsCleared((c) => !c)}
            style={{
              padding: "0.45rem 0.8rem",
              borderRadius: "999px",
              fontSize: "0.78rem",
              fontWeight: 600,
              background: isCleared ? "#F59E0B" : "rgba(0,0,0,0.45)",
              color: isCleared ? "#09090B" : "#fff",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <EyeOff size={14} /> Clear Text (C)
          </button>

          <button
            onClick={() => setIsBlackout((b) => !b)}
            style={{
              padding: "0.45rem 0.8rem",
              borderRadius: "999px",
              fontSize: "0.78rem",
              fontWeight: 600,
              background: isBlackout ? "#EF4444" : "rgba(0,0,0,0.45)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <Square size={13} fill="currentColor" /> Blackout (B)
          </button>

          <button
            onClick={() => setShowJumpStrip((g) => !g)}
            style={{
              padding: "0.45rem 0.8rem",
              borderRadius: "999px",
              fontSize: "0.78rem",
              fontWeight: 600,
              background: "rgba(0,0,0,0.45)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <List size={13} /> Slides (G)
          </button>

          <button
            onClick={openProjectorWindow}
            style={{
              padding: "0.45rem 0.8rem",
              borderRadius: "999px",
              fontSize: "0.78rem",
              fontWeight: 600,
              background: projectorConnected
                ? "#16A34A"
                : "rgba(37,99,235,0.85)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <ExternalLink size={13} />{" "}
            {projectorConnected ? "2nd Screen Live" : "2nd Screen"}
          </button>

          <button
            onClick={onClose}
            style={{
              padding: "0.45rem",
              borderRadius: "999px",
              background: "rgba(0,0,0,0.55)",
              color: "#fff",
              display: "flex",
            }}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 10,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "0 3rem",
          ...getPositionStyle(slide.position),
          opacity: isCleared || fading ? 0 : 1,
          transform: fading ? "scale(0.985)" : "scale(1)",
          transition: "opacity 0.22s ease, transform 0.22s ease",
        }}
      >
        {slide.isCountdown ? (
          <div>
            <div
              className={slideFont.className}
              style={{
                fontSize: "clamp(1.4rem, 2.8vw, 2.25rem)",
                fontWeight: 600,
                opacity: 0.85,
                marginBottom: "0.5rem",
                textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
              }}
            >
              {slide.heading || "Service Begins In"}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: "clamp(4rem, 11vw, 8.5rem)",
                fontWeight: 700,
                letterSpacing: "0.04em",
                lineHeight: 1,
                textShadow: hasMedia ? "0 4px 28px rgba(0,0,0,0.6)" : "none",
              }}
            >
              {mins}:{secs}
            </div>
          </div>
        ) : slide.isTitleSlide ? (
          <>
            <h1
              className={slideFont.className}
              style={{
                fontSize: "clamp(2.5rem, 6vw, 4.75rem)",
                fontWeight: 700,
                textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
              }}
            >
              {slide.title}
            </h1>
            {slide.subtitle && (
              <p
                className={slideFont.className}
                style={{
                  marginTop: "0.75rem",
                  fontSize: "1.5rem",
                  opacity: 0.8,
                }}
              >
                {slide.subtitle}
              </p>
            )}
          </>
        ) : slide.isCustomSlide ? (
          <div style={{ maxWidth: "60rem" }}>
            {slide.heading && (
              <h2
                className={slideFont.className}
                style={{
                  fontSize: "clamp(2.25rem, 5vw, 4rem)",
                  fontWeight: 700,
                  marginBottom: "1rem",
                  textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
                }}
              >
                {slide.heading}
              </h2>
            )}
            {slide.text && (
              <p
                className={slideFont.className}
                style={{
                  fontSize: "clamp(1.35rem, 3vw, 2.35rem)",
                  lineHeight: 1.45,
                  whiteSpace: "pre-line",
                  opacity: 0.92,
                  textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
                }}
              >
                {slide.text}
              </p>
            )}
          </div>
        ) : (
          <p
            className={slideFont.className}
            style={{
              fontSize:
                fontSize === "large"
                  ? "clamp(1.85rem, 4.2vw, 3.5rem)"
                  : "clamp(1.45rem, 3vw, 2.6rem)",
              fontWeight: 600,
              lineHeight: 1.42,
              whiteSpace: "pre-line",
              maxWidth: "64rem",
              textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
            }}
          >
            {slide.text}
          </p>
        )}
      </div>

      {isBlackout && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 15,
            backgroundColor: "rgba(0,0,0,0.82)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              padding: "0.5rem 1.1rem",
              borderRadius: "999px",
              background: "#EF4444",
              color: "#fff",
              fontSize: "0.85rem",
              fontWeight: 700,
            }}
          >
            SCREEN BLACKED OUT — Press B to Restore
          </span>
        </div>
      )}

      <div
        style={{
          position: "relative",
          zIndex: 25,
          display: "flex",
          flexDirection: "column",
          gap: "0.65rem",
          padding: "0.75rem 1.5rem 1.25rem",
        }}
      >
        {showJumpStrip && slides.length > 1 && (
          <div
            style={{
              display: "flex",
              gap: "0.45rem",
              overflowX: "auto",
              paddingBottom: "0.25rem",
              justifyContent: slides.length <= 6 ? "center" : "flex-start",
            }}
          >
            {slides.map((s: any, idx: number) => {
              const active = idx === currentIdx;
              const previewText = s.isCountdown
                ? `⏱ ${s.heading || "Countdown"}`
                : s.isTitleSlide
                ? `🎵 ${s.title}`
                : s.isCustomSlide
                ? `📌 ${s.heading || "Custom"}`
                : (s.text || "").split("\n")[0];

              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIdx(idx)}
                  style={{
                    minWidth: "135px",
                    maxWidth: "175px",
                    padding: "0.45rem 0.65rem",
                    borderRadius: "0.65rem",
                    background: active
                      ? "var(--accent)"
                      : "rgba(15, 23, 42, 0.72)",
                    color: active ? "var(--accent-text)" : "#F8FAFC",
                    border: active
                      ? "1.5px solid #fff"
                      : "1px solid rgba(255,255,255,0.18)",
                    textAlign: "left",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      opacity: 0.8,
                    }}
                  >
                    Slide {idx + 1}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 500,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {previewText}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "1.25rem",
          }}
        >
          <button
            onClick={() => setCurrentIdx((i: number) => Math.max(i - 1, 0))}
            disabled={currentIdx === 0}
            style={{
              padding: "0.55rem",
              borderRadius: "999px",
              background: "rgba(0,0,0,0.45)",
              color: "#fff",
              opacity: currentIdx === 0 ? 0.3 : 1,
            }}
          >
            <ChevronLeft size={20} />
          </button>
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 500,
              color: "#fff",
              background: "rgba(0,0,0,0.4)",
              padding: "0.35rem 0.85rem",
              borderRadius: "999px",
            }}
          >
            Space / Arrows: Next • C: Clear Text • B: Blackout • G: Slides
          </span>
          <button
            onClick={() =>
              setCurrentIdx((i: number) => Math.min(i + 1, slides.length - 1))
            }
            disabled={currentIdx === slides.length - 1}
            style={{
              padding: "0.55rem",
              borderRadius: "999px",
              background: "rgba(0,0,0,0.45)",
              color: "#fff",
              opacity: currentIdx === slides.length - 1 ? 0.3 : 1,
            }}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
