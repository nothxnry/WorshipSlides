import React from "react";

export function parseCustomMedia(
  url: string,
  uploadedKind?: "video" | "image" | ""
) {
  const clean = (url || "").trim();
  if (!clean) return { kind: "none" as const, src: "" };

  if (clean.startsWith("blob:") || clean.startsWith("data:")) {
    if (uploadedKind === "video" || clean.startsWith("data:video")) {
      return { kind: "video" as const, src: clean };
    }
    return { kind: "image" as const, src: clean };
  }

  const ytMatch = clean.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    const base = ["https://youtube.com", "embed", id].join("/");
    return {
      kind: "youtube" as const,
      src: `${base}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1`,
    };
  }

  const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    const base = ["https://vimeo.com", "video", id].join("/");
    return {
      kind: "vimeo" as const,
      src: `${base}?background=1&autoplay=1&loop=1&muted=1`,
    };
  }

  if (clean.includes("google.com")) {
    const driveMatch = clean.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      const base = ["https://google.com", "uc"].join("/");
      return {
        kind: "image" as const,
        src: `${base}?export=view&id=${driveMatch[1]}`,
      };
    }
  }

  const lowerPath = clean.split("?")[0].toLowerCase();
  if (
    lowerPath.endsWith(".mp4") ||
    lowerPath.endsWith(".webm") ||
    lowerPath.endsWith(".ogg") ||
    lowerPath.endsWith(".mov")
  ) {
    return { kind: "video" as const, src: clean };
  }

  return { kind: "image" as const, src: clean };
}

export function MediaBg({
  url,
  uploadedKind,
  overlayDarkness = 45,
  onImageError,
}: {
  url: string;
  uploadedKind?: "video" | "image" | "";
  overlayDarkness?: number;
  onImageError?: () => void;
}) {
  const media = parseCustomMedia(url, uploadedKind);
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
