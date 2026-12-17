"use client";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { coverFraming, type CoverFraming } from "@/lib/invitations/cover";
import { CoastalAmpersand } from "@/components/templates/coastal-ampersand";

const clamp = (v: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, v));

/**
 * Drag-to-position preview. Drawn like the chosen design's own cover (scaled from a
 * 390px-wide phone) and uses the same framing rule, so what you frame is what guests see.
 */
export function CoverPositioner({
  src,
  design = "classic",
  colors,
  bride,
  groom,
  eyebrow = "",
  date,
  value,
  onChange,
}: {
  src: string;
  design?: "classic" | "coastal";
  /** Coastal colour set: its text and paper colours for the cover. */
  colors?: { ink: string; paper: string };
  bride: string;
  groom: string;
  eyebrow?: string;
  date: string;
  value: CoverFraming;
  onChange: (value: CoverFraming) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const photoBox = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; start: CoverFraming } | null>(
    null,
  );
  const [dragging, setDragging] = useState(false);
  const style = coverFraming(value);

  /** How far the photo extends past the frame, in pixels, at a zoom level. */
  function spare() {
    // Coastal's photo starts below the names, so measure the photo's own area.
    const box = photoBox.current,
      img = image.current;
    if (!box || !img?.naturalWidth) return null;
    const w = box.clientWidth,
      h = box.clientHeight;
    const cover = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    return {
      x: img.naturalWidth * cover * value.cover_zoom - w,
      y: img.naturalHeight * cover * value.cover_zoom - h,
    };
  }
  function shift(from: CoverFraming, dx: number, dy: number) {
    const room = spare();
    if (!room) return;
    onChange({
      ...value,
      cover_x: Math.round(
        room.x > 1 ? clamp(from.cover_x - (dx / room.x) * 100) : from.cover_x,
      ),
      cover_position: Math.round(
        room.y > 1
          ? clamp(from.cover_position - (dy / room.y) * 100)
          : from.cover_position,
      ),
    });
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: value };
    setDragging(true);
  }
  function moveTo(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current,
      box = frame.current;
    if (!d || !box) return;
    // The workspace is scaled on desktop, so convert screen to layout pixels.
    const scale = box.getBoundingClientRect().width / box.offsetWidth || 1;
    shift(d.start, (e.clientX - d.x) / scale, (e.clientY - d.y) / scale);
  }
  function end() {
    drag.current = null;
    setDragging(false);
  }
  const moved =
    value.cover_x !== 50 ||
    value.cover_position !== 50 ||
    value.cover_zoom !== 1;

  return (
    <div className="cover-positioner">
      <div
        ref={frame}
        className="cover-frame"
        data-design={design}
        style={
          colors
            ? ({ "--cover-ink": colors.ink, "--cover-paper": colors.paper } as CSSProperties)
            : undefined
        }
        data-dragging={dragging || undefined}
        role="application"
        aria-label="Cover preview. Use the arrow keys to move the photo."
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={moveTo}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={(e) => {
          const step = {
            ArrowLeft: [12, 0],
            ArrowRight: [-12, 0],
            ArrowUp: [0, 12],
            ArrowDown: [0, -12],
          }[e.key];
          if (!step) return;
          e.preventDefault();
          shift(value, step[0], step[1]);
        }}
      >
        <div ref={photoBox} className="cover-frame-photo">
          {src ? (
            <div className="cover-frame-zoom" style={style.zoom}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={image}
                src={src}
                alt=""
                draggable={false}
                style={style.image}
              />
            </div>
          ) : (
            <p className="cover-frame-empty">
              Your cover photo goes here. Portrait photos fill a phone best.
            </p>
          )}
        </div>
        {design === "coastal" ? (
          <div className="cover-frame-text" aria-hidden="true">
            <div className="cover-coastal-title">
              <p>THE WEDDING OF</p>
              <div className="cover-coastal-names">
                <span>{groom || "Groom"}</span>
                <em>
                  <CoastalAmpersand />
                </em>
                <span>{bride || "Bride"}</span>
              </div>
              {date && <p className="cover-coastal-date">{date.toUpperCase()}</p>}
            </div>
          </div>
        ) : (
          <div
            className="cover-frame-text"
            data-empty={!src || undefined}
            aria-hidden="true"
          >
            <div className="cover-classic-content">
              {eyebrow && <p className="cover-classic-eyebrow">{eyebrow}</p>}
              <div className="cover-classic-names">
                <span>{bride || "Bride"}</span>
                <em>&amp;</em>
                <span>{groom || "Groom"}</span>
              </div>
              <i className="cover-classic-rule" />
              {date && <p className="cover-classic-date">{date}</p>}
            </div>
          </div>
        )}
      </div>
      {src && (
        <div className="cover-controls">
          <p>
            <strong>Drag the photo</strong> to choose what guests see. Zoom in
            for more room to move it.
          </p>
          <label>
            Zoom
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={value.cover_zoom}
              aria-valuetext={`${Math.round(value.cover_zoom * 100)}%`}
              onChange={(e) =>
                onChange({ ...value, cover_zoom: Number(e.target.value) })
              }
            />
            <output>{Math.round(value.cover_zoom * 100)}%</output>
          </label>
          <button
            type="button"
            className="edit-link"
            disabled={!moved}
            onClick={() =>
              onChange({ cover_x: 50, cover_position: 50, cover_zoom: 1 })
            }
          >
            Reset position
          </button>
        </div>
      )}
    </div>
  );
}
