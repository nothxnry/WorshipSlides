import React, { useState, useRef } from "react";
import {
  Plus,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Music,
} from "lucide-react";
import { WORSHIP_FONTS } from "./fonts";

export interface CanvasElement {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  fontFamily?: string;
  color: string;
  bold: boolean;
  align: "left" | "center" | "right";
  bgBox?: string;
}

export function CustomSlideEditor({
  entry,
  onChange,
}: {
  entry: any;
  onChange: (updated: any) => void;
}) {
  const elements: CanvasElement[] =
    Array.isArray(entry.elements) && entry.elements.length > 0
      ? entry.elements
      : [
          {
            id: "el-1",
            text: entry.heading || "Double-click or edit text below",
            x: 50,
            y: 38,
            width: 80,
            fontSize: 4.2,
            fontFamily: "'Jost', sans-serif",
            color: "#FFFFFF",
            bold: true,
            align: "center",
          },
          ...(entry.body
            ? [
                {
                  id: "el-2",
                  text: entry.body,
                  x: 50,
                  y: 62,
                  width: 80,
                  fontSize: 2.6,
                  fontFamily: "'Inter', sans-serif",
                  color: "#E2E8F0",
                  bold: false,
                  align: "center" as const,
                },
              ]
            : []),
        ];

  const [selectedId, setSelectedId] = useState<string>(elements[0]?.id || "");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const selectedEl = elements.find((e) => e.id === selectedId) || elements[0];

  function updateElements(next: CanvasElement[]) {
    onChange({
      ...entry,
      heading: next[0]?.text || entry.heading || "Custom Slide",
      elements: next,
    });
  }

  function updateSelected(patch: Partial<CanvasElement>) {
    if (!selectedEl) return;
    updateElements(
      elements.map((el) => (el.id === selectedEl.id ? { ...el, ...patch } : el))
    );
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!draggingId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    let nx = ((e.clientX - rect.left) / rect.width) * 100;
    let ny = ((e.clientY - rect.top) / rect.height) * 100;

    if (Math.abs(nx - 50) < 2) nx = 50;
    if (Math.abs(ny - 50) < 2) ny = 50;

    nx = Math.max(5, Math.min(95, Math.round(nx * 10) / 10));
    ny = Math.max(5, Math.min(95, Math.round(ny * 10) / 10));

    updateElements(
      elements.map((el) => (el.id === draggingId ? { ...el, x: nx, y: ny } : el))
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      {/* Canva-style Top Mini Toolbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.35rem",
          padding: "0.45rem 0.55rem",
          borderRadius: "0.6rem",
          background: "var(--surface-subtle)",
          border: "1px solid var(--border-outer)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.3rem",
          }}
        >
          <button
            type="button"
            onClick={() => {
              const id = `el-${Date.now()}`;
              const next: CanvasElement[] = [
                ...elements,
                {
                  id,
                  text: "New Text Box",
                  x: 50,
                  y: 50,
                  width: 70,
                  fontSize: 3.0,
                  fontFamily: "'Jost', sans-serif",
                  color: "#FFFFFF",
                  bold: true,
                  align: "center",
                },
              ];
              updateElements(next);
              setSelectedId(id);
            }}
            style={{
              padding: "0.25rem 0.5rem",
              borderRadius: "0.4rem",
              background: "var(--accent)",
              color: "var(--accent-text)",
              fontSize: "0.72rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "0.2rem",
            }}
          >
            <Plus size={12} /> Add Text
          </button>

          {selectedEl && (
            <>
              {/* 20-Font Selector */}
              <select
                value={selectedEl.fontFamily || "'Jost', sans-serif"}
                onChange={(e) => updateSelected({ fontFamily: e.target.value })}
                style={{
                  width: "auto",
                  maxWidth: "135px",
                  padding: "0.22rem 0.35rem",
                  fontSize: "0.7rem",
                  borderRadius: "0.35rem",
                }}
              >
                {WORSHIP_FONTS.map((f) => (
                  <option key={f.id} value={f.family}>
                    {f.name.split(" (")[0]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => updateSelected({ bold: !selectedEl.bold })}
                style={{
                  padding: "0.25rem 0.4rem",
                  borderRadius: "0.35rem",
                  background: selectedEl.bold
                    ? "var(--accent-soft)"
                    : "transparent",
                  color: selectedEl.bold ? "var(--accent)" : "var(--ink)",
                }}
              >
                <Bold size={13} />
              </button>

              {(["left", "center", "right"] as const).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => updateSelected({ align: al })}
                  style={{
                    padding: "0.25rem 0.35rem",
                    borderRadius: "0.35rem",
                    background:
                      selectedEl.align === al
                        ? "var(--accent-soft)"
                        : "transparent",
                    color:
                      selectedEl.align === al ? "var(--accent)" : "var(--ink)",
                  }}
                >
                  {al === "left" ? (
                    <AlignLeft size={13} />
                  ) : al === "center" ? (
                    <AlignCenter size={13} />
                  ) : (
                    <AlignRight size={13} />
                  )}
                </button>
              ))}

              <input
                type="color"
                value={selectedEl.color}
                onChange={(e) => updateSelected({ color: e.target.value })}
                title="Text Color"
                style={{
                  width: "24px",
                  height: "24px",
                  padding: 0,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                }}
              />

              <select
                value={selectedEl.fontSize}
                onChange={(e) =>
                  updateSelected({ fontSize: Number(e.target.value) })
                }
                style={{
                  width: "auto",
                  padding: "0.2rem 0.35rem",
                  fontSize: "0.7rem",
                  borderRadius: "0.35rem",
                }}
              >
                <option value={2.0}>Small</option>
                <option value={2.8}>Medium</option>
                <option value={3.8}>Large</option>
                <option value={5.0}>XL Title</option>
                <option value={6.5}>Banner XXL</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  updateSelected({
                    bgBox: selectedEl.bgBox ? "" : "rgba(0,0,0,0.55)",
                  })
                }
                style={{
                  padding: "0.22rem 0.45rem",
                  borderRadius: "0.35rem",
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  background: selectedEl.bgBox
                    ? "var(--accent-soft)"
                    : "transparent",
                  color: selectedEl.bgBox ? "var(--accent)" : "var(--muted)",
                }}
              >
                Pill Box
              </button>

              {elements.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const filtered = elements.filter(
                      (e) => e.id !== selectedEl.id
                    );
                    updateElements(filtered);
                    setSelectedId(filtered[0]?.id || "");
                  }}
                  style={{ color: "#EF4444", padding: "0.2rem" }}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Attach Audio Trigger to this Slide */}
        <label
          style={{
            fontSize: "0.7rem",
            fontWeight: 600,
            color: entry.audioName ? "#16A34A" : "var(--accent)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
        >
          <Music size={12} />
          {entry.audioName
            ? `Audio: ${entry.audioName.slice(0, 14)}`
            : "+ Slide Audio"}
          <input
            type="file"
            accept="audio/*"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const audioUrl = URL.createObjectURL(file);
              onChange({
                ...entry,
                audioUrl,
                audioName: file.name,
                audioLoop: true,
              });
            }}
          />
        </label>
      </div>

      {/* 16:9 Interactive Drag Canvas */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDraggingId(null)}
        onPointerLeave={() => setDraggingId(null)}
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "16 / 9",
          borderRadius: "0.75rem",
          overflow: "hidden",
          background: entry.originalBgUrl
            ? `url(${entry.originalBgUrl}) center/cover`
            : entry.originalBgColor || "#0F172A",
          border: "1px solid var(--border-outer)",
          userSelect: "none",
          touchAction: "none",
        }}
      >
        {draggingId && (
          <>
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                bottom: 0,
                width: "1px",
                background: "rgba(56,189,248,0.45)",
                pointerEvents: "none",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: 0,
                right: 0,
                height: "1px",
                background: "rgba(56,189,248,0.45)",
                pointerEvents: "none",
              }}
            />
          </>
        )}

        {elements.map((el) => {
          const isSel = el.id === selectedEl?.id;
          return (
            <div
              key={el.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                setSelectedId(el.id);
                setDraggingId(el.id);
              }}
              style={{
                position: "absolute",
                left: `${el.x}%`,
                top: `${el.y}%`,
                width: `${el.width}%`,
                transform: "translate(-50%, -50%)",
                cursor: draggingId === el.id ? "grabbing" : "grab",
                padding: el.bgBox ? "0.3rem 0.6rem" : "0.15rem",
                background: el.bgBox || "transparent",
                borderRadius: "0.35rem",
                border: isSel
                  ? "1.5px dashed #38BDF8"
                  : "1px dashed rgba(255,255,255,0.2)",
                fontFamily: el.fontFamily || "'Jost', sans-serif",
                color: el.color,
                fontWeight: el.bold ? 700 : 500,
                fontSize: `${Math.max(11, el.fontSize * 3.8)}px`,
                textAlign: el.align,
                whiteSpace: "pre-line",
                lineHeight: 1.3,
              }}
            >
              {el.text || "Click below to type"}
            </div>
          );
        })}
      </div>

      {/* Text input for the selected element */}
      {selectedEl && (
        <textarea
          rows={2}
          placeholder="Type text for the selected box..."
          value={selectedEl.text}
          onChange={(e) => updateSelected({ text: e.target.value })}
          style={{ fontSize: "0.82rem" }}
        />
      )}
    </div>
  );
}
