"use client";
import { useRef, useState, type PointerEvent } from "react";
import { photoFraming, type OpeningFraming } from "@/lib/invitations/cover";

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const centred: OpeningFraming = { opening_x: 50, opening_y: 50, opening_zoom: 1 };

/**
 * Drag and zoom for the Coastal opening card's square photo. Same framing rule
 * as the card itself, so what you frame here is what guests see.
 */
export function PhotoPositioner({
  src,
  value,
  onChange,
}: {
  src: string;
  value: OpeningFraming;
  onChange: (value: OpeningFraming) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; start: OpeningFraming } | null>(null);
  const [dragging, setDragging] = useState(false);
  const style = photoFraming(value.opening_x, value.opening_y, value.opening_zoom);

  function shift(from: OpeningFraming, dx: number, dy: number) {
    const frame = box.current,
      img = image.current;
    if (!frame || !img?.naturalWidth) return;
    const w = frame.clientWidth,
      h = frame.clientHeight;
    const fit = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const roomX = img.naturalWidth * fit * value.opening_zoom - w;
    const roomY = img.naturalHeight * fit * value.opening_zoom - h;
    onChange({
      ...value,
      opening_x: Math.round(roomX > 1 ? clamp(from.opening_x - (dx / roomX) * 100) : from.opening_x),
      opening_y: Math.round(roomY > 1 ? clamp(from.opening_y - (dy / roomY) * 100) : from.opening_y),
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
      frame = box.current;
    if (!d || !frame) return;
    // The workspace is scaled on desktop, so convert screen to layout pixels.
    const scale = frame.getBoundingClientRect().width / frame.offsetWidth || 1;
    shift(d.start, (e.clientX - d.x) / scale, (e.clientY - d.y) / scale);
  }
  function end() {
    drag.current = null;
    setDragging(false);
  }
  const moved =
    value.opening_x !== 50 || value.opening_y !== 50 || value.opening_zoom !== 1;

  return (
    <div className="photo-positioner">
      <div
        ref={box}
        className="photo-positioner-frame"
        data-dragging={dragging || undefined}
        role="application"
        aria-label="Opening card photo. Use the arrow keys to move the photo."
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={moveTo}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={(e) => {
          const step = {
            ArrowLeft: [8, 0],
            ArrowRight: [-8, 0],
            ArrowUp: [0, 8],
            ArrowDown: [0, -8],
          }[e.key];
          if (!step) return;
          e.preventDefault();
          shift(value, step[0], step[1]);
        }}
      >
        <div className="photo-positioner-zoom" style={style.zoom}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={image} src={src} alt="" draggable={false} style={style.image} />
        </div>
      </div>
      <div className="cover-controls">
        <p>
          <strong>Drag the photo</strong> to choose what shows in the card.
        </p>
        <label>
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={value.opening_zoom}
            aria-valuetext={`${Math.round(value.opening_zoom * 100)}%`}
            onChange={(e) => onChange({ ...value, opening_zoom: Number(e.target.value) })}
          />
          <output>{Math.round(value.opening_zoom * 100)}%</output>
        </label>
        <button
          type="button"
          className="edit-link"
          disabled={!moved}
          onClick={() => onChange(centred)}
        >
          Reset position
        </button>
      </div>
    </div>
  );
}
