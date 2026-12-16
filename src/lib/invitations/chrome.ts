import { coastalColorSet, coastalColorSets } from "./coastal-options";

/**
 * The colour around an invitation: the phone's status and toolbar areas
 * (theme-color, and the page background newer Safari samples instead).
 */
export function invitationChrome(componentKey: string, theme: Record<string, unknown> | null) {
  if (componentKey === "coastal") {
    const id = coastalColorSet(theme?.coastal_colors);
    return coastalColorSets.find((set) => set.id === id)?.paper ?? "#eae2d9";
  }
  return "#f7f4ef";
}
