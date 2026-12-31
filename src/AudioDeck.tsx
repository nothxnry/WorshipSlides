import React, { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX, Play, Pause, Repeat, Music } from "lucide-react";

export function AudioDeck({ activeSlide }: { activeSlide: any }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioTrackName, setAudioTrackName] = useState<string>("");
  const [audioSrc, setAudioSrc] = useState<string>("");
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioLoop, setAudioLoop] = useState<boolean>(true);
  const [audioVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    if (activeSlide?.audioUrl && audioSrc !== activeSlide.audioUrl) {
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
  }, [activeSlide?.audioUrl]);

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

  return (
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
      <audio
        ref={audioRef}
        src={audioSrc || undefined}
        loop={audioLoop}
        onEnded={() => setIsAudioPlaying(false)}
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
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
            style={{ padding: "0.3rem 0.55rem", borderRadius: "0.4rem", background: "#2563EB", color: "#fff", display: "flex" }}
          >
            {isAudioPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>

          <button
            onClick={handleFadeOutAudio}
            style={{ padding: "0.28rem 0.5rem", borderRadius: "0.4rem", background: "rgba(255,255,255,0.08)", color: "#E2E8F0", fontSize: "0.7rem", fontWeight: 600 }}
          >
            Fade Out
          </button>

          <button
            onClick={() => setAudioLoop((l) => !l)}
            title="Loop Audio"
            style={{ padding: "0.3rem", borderRadius: "0.4rem", background: audioLoop ? "rgba(56,189,248,0.2)" : "transparent", color: audioLoop ? "#38BDF8" : "#64748B" }}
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
  );
}
