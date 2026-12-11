"use client";

import {
  coastalPalettes,
  type DressColour,
} from "@/lib/invitations/coastal-options";
import { Icon, IconButton } from "./editor/controls";

export function CoastalPaletteEditor({
  colors,
  onChange,
}: {
  colors: DressColour[];
  onChange: (colors: DressColour[]) => void;
}) {
  const preset = coastalPalettes.find(
    (p) =>
      p.colors.length === colors.length &&
      p.colors.every(
        (c, i) => c.name === colors[i].name && c.color === colors[i].color,
      ),
  );
  return (
    <div className="space-y-5">
      <fieldset className="palette-options">
        <legend>Suggested colours</legend>
        {coastalPalettes.map((p) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={preset?.name === p.name}
            onClick={() => onChange(p.colors.map((c) => ({ ...c })))}
          >
            <span aria-hidden="true">
              {p.colors.map((c) => (
                <i key={c.name} style={{ background: c.color }} />
              ))}
            </span>
            {p.name}
          </button>
        ))}
      </fieldset>
      <ul className="swatch-list">
        {colors.map((c, i) => (
          <li key={i}>
            <input
              type="color"
              aria-label={`Colour ${i + 1}`}
              value={c.color}
              onChange={(e) =>
                onChange(
                  colors.map((v, n) =>
                    n === i ? { ...v, color: e.target.value.toUpperCase() } : v,
                  ),
                )
              }
            />
            <input
              className="input"
              aria-label={`Colour ${i + 1} name`}
              value={c.name}
              maxLength={40}
              onChange={(e) =>
                onChange(
                  colors.map((v, n) =>
                    n === i ? { ...v, name: e.target.value } : v,
                  ),
                )
              }
            />
            <IconButton
              icon="trash"
              label={`Remove colour ${i + 1}`}
              disabled={colors.length <= 1}
              onClick={() => onChange(colors.filter((_, n) => n !== i))}
            />
          </li>
        ))}
      </ul>
      <button
        className="btn btn-secondary"
        type="button"
        disabled={colors.length >= 6}
        onClick={() =>
          onChange([
            ...colors,
            { color: "#D5CABC", name: `Colour ${colors.length + 1}` },
          ])
        }
      >
        <Icon name="plus" /> Add colour
      </button>
    </div>
  );
}
