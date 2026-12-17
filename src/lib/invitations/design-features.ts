/** Editor features that only some invitation designs show to guests. */
export type DesignKey = "classic" | "coastal";
export type DesignFeature =
  | "gifts"
  | "colours"
  | "opening_message"
  | "story_heading"
  | "opening_photo";

export const designNames: Record<DesignKey, string> = {
  classic: "Classic",
  coastal: "Coastal",
};

const notShown: Record<DesignKey, DesignFeature[]> = {
  classic: ["gifts", "colours", "opening_photo"],
  coastal: ["opening_message", "story_heading"],
};

export function designShows(design: DesignKey, feature: DesignFeature) {
  return !notShown[design].includes(feature);
}
