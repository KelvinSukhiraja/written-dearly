import type { CSSProperties } from "react";

export type CoverFraming = {
  cover_x: number;
  cover_position: number;
  cover_zoom: number;
};

/** One framing rule for the editor preview and every invitation design.
 *  `image` goes on the photo, `zoom` on a wrapper that fills the frame. */
export function coverFraming(theme: CoverFraming): {
  image: CSSProperties;
  zoom: CSSProperties;
} {
  return photoFraming(theme.cover_x, theme.cover_position, theme.cover_zoom);
}

/** The same rule for any photo: focus point in percent, zoom 1–3. */
export function photoFraming(x: number, y: number, zoom: number) {
  const focus = `${x}% ${y}%`;
  return {
    image: { objectPosition: focus } as CSSProperties,
    zoom: (zoom > 1
      ? { transform: `scale(${zoom})`, transformOrigin: focus }
      : {}) as CSSProperties,
  };
}

/** Where the Coastal opening card's photo sits in its square. */
export type OpeningFraming = {
  opening_x: number;
  opening_y: number;
  opening_zoom: number;
};
