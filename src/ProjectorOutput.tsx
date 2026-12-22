import React, { useState, useEffect } from "react";
import { MotionCanvas } from "./MotionCanvas";

export function ProjectorOutput({
  presets,
  fonts,
}: {
  presets: any[];
  fonts: any[];
}) {
  const [state, setState] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem("ws_live_state") || "null");
    } catch {
      return null;
    }
  });
  const [secondsLeft, setSecondsLeft] = useState<number>(300);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "ws_live_state" && e.newValue) {
        try {
          setState(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel("worshipslides_sync");
      channel.onmessage = (ev) => {
        if (ev.data) setState(ev.data);
      };
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
    };
  }, []);

  useEffect(() => {
    if (!state?.slide?.isCountdown) return;
    setSecondsLeft(state.slide.durationSeconds || 300);
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [
    state?.slide?.isCountdown,
    state?.slide?.durationSeconds,
    state?.currentIdx,
  ]);

  if (!state || !state.slide) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "#020617",
          color: "#94A3B8",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Inter, sans-serif",
          textAlign: "center",
          padding: "2rem",
        }}
      >
        <div
          style={{
            fontSize: "1.25rem",
            fontWeight: 600,
            color: "#F8FAFC",
            marginBottom: "0.5rem",
          }}
        >
          WorshipSlides Projector Output Ready
        </div>
        <div style={{ fontSize: "0.9rem" }}>
          Drag this window to your projector screen and click Present on your
          control laptop.
        </div>
      </div>
    );
  }

  const {
    slide,
    defaultBg,
    customMediaUrl,
    overlayDarkness = 45,
    slideFontId,
    fontSize = "large",
    isBlackout,
    isCleared,
  } = state;
  const overrideBg = slide.bgId
    ? presets.find((p) => p.id === slide.bgId)
    : null;
  const activeBg = overrideBg || defaultBg || presets[0];
  const slideFont = fonts.find((f) => f.id === slideFontId) || fonts[0];

  const trimmedCustomUrl = (customMediaUrl || "").trim();
  const useCustomMedia = !overrideBg && trimmedCustomUrl.length > 0;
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
  return (
    <div
      className={!hasMedia ? activeBg.className : ""}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "#020617",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 4rem",
        textAlign: "center",
        userSelect: "none",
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
          zIndex: 10,
          opacity: isCleared ? 0 : 1,
          transition: "opacity 0.25s ease",
          maxWidth: "68rem",
        }}
      >
        {slide.isCountdown ? (
          <div>
            <div
              className={slideFont.className}
              style={{
                fontSize: "clamp(1.5rem, 3vw, 2.5rem)",
                fontWeight: 600,
                opacity: 0.85,
                marginBottom: "0.75rem",
                textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
              }}
            >
              {slide.heading || "Service Begins In"}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: "clamp(4.5rem, 12vw, 9rem)",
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
                fontSize: "clamp(2.75rem, 6.5vw, 5rem)",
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
                  fontSize: "1.65rem",
                  opacity: 0.85,
                }}
              >
                {slide.subtitle}
              </p>
            )}
          </>
        ) : slide.isCustomSlide ? (
          <div>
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
                  fontSize: "clamp(1.4rem, 3.2vw, 2.5rem)",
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
                  ? "clamp(2rem, 4.5vw, 3.85rem)"
                  : "clamp(1.5rem, 3.2vw, 2.75rem)",
              fontWeight: 600,
              lineHeight: 1.42,
              whiteSpace: "pre-line",
              textShadow: hasMedia ? "0 4px 24px rgba(0,0,0,0.55)" : "none",
            }}
          >
            {slide.text}
          </p>
        )}
      </div>

      {/* Smooth Blackout Curtain */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 30,
          backgroundColor: "#000000",
          opacity: isBlackout ? 1 : 0,
          pointerEvents: "none",
          transition: "opacity 0.3s ease",
        }}
      />
    </div>
  );
}
