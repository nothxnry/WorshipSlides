import React from "react";

export function parseCustomMedia(url: string) {
  const clean = (url || "").trim();
  if (!clean) return { kind: "none" as const, src: "" };

  // YouTube links (watch?v=, youtu.be/, embed/, shorts/)
  const ytMatch = clean.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      kind: "youtube" as const,
      src: `https://youtube.com{id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1`,
    };
  }

  // Vimeo links
  const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return {
      kind: "vimeo" as const,
      src: `https://vimeo.com{id}?background=1&autoplay=1&loop=1&muted=1`,
    };
  }

  // Google Drive sharing link -> direct image stream
  if (clean.includes("google.com")) {
    const driveMatch = clean.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return {
        kind: "image" as const,
        src: `https://google.com{driveMatch[1]}`,
      };
    }
  }

  // Direct video files (.mp4, .webm, .ogg, .mov)
  const lowerPath = clean.split("?")[0].toLowerCase();
  if (
    lowerPath.endsWith(".mp4") ||
    lowerPath.endsWith(".webm") ||
    lowerPath.endsWith(".ogg") ||
    lowerPath.endsWith(".mov")
  ) {
    return { kind: "video" as const, src: clean };
  }

  // Fallback: Image URL (.jpg, .png, .webp, .gif, Unsplash, Pexels, etc.)
  return { kind: "image" as const, src: clean };
}

export function MediaBg({
  url,
  overlayDarkness = 45,
  onImageError,
}: {
  url: string;
  overlayDarkness?: number;
  onImageError?: () => void;
}) {
  const media = parseCustomMedia(url);
  if (media.kind === "none") return null;

  return (
    <>
      {media.kind === "youtube" || media.kind === "vimeo" ? (
        <iframe
          key={media.src}
          src={media.src}
          title="Background Video"
          allow="autoplay; fullscreen"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: "177.78vh",
            height: "100vh",
            minWidth: "100%",
            minHeight: "56.25vw",
            transform: "translate(-50%, -50%)",
            border: "none",
            pointerEvents: "none",
          }}
        />
      ) : media.kind === "video" ? (
        <video
          key={media.src}
          src={media.src}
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
      ) : (
        <img
          src={media.src}
          alt=""
          onError={onImageError}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "#000",
          opacity: overlayDarkness / 100,
          pointerEvents: "none",
        }}
      />
    </>
  );
}
