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
  const focus = `${theme.cover_x}% ${theme.cover_position}%`;
  return {
    image: { objectPosition: focus },
    zoom:
      theme.cover_zoom > 1
        ? { transform: `scale(${theme.cover_zoom})`, transformOrigin: focus }
        : {},
  };
}
