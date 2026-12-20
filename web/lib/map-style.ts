// The map style follows the site theme, also when the theme changes while
// the map is open.

import type { Map as MapLibre } from "maplibre-gl";

const KEY = process.env.NEXT_PUBLIC_MAP_KEY ?? "";
const REGION = process.env.NEXT_PUBLIC_REGION ?? "ap-south-1";

export const hasMapKey = KEY !== "";

export const isDark = () =>
  document.documentElement.dataset.theme === "dark" ||
  (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);

export const mapStyle = (dark = isDark()) =>
  `https://maps.geo.${REGION}.amazonaws.com/v2/styles/Monochrome/descriptor?key=${KEY}&color-scheme=${dark ? "Dark" : "Light"}`;

// Swaps the style when the theme flips. Returns the clean up.
export function followTheme(m: MapLibre) {
  let dark = isDark();
  const check = () => {
    if (isDark() === dark) return;
    dark = !dark;
    m.setStyle(mapStyle(dark), { diff: false });
  };
  const watch = new MutationObserver(check);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const media = matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", check);
  return () => {
    watch.disconnect();
    media.removeEventListener("change", check);
  };
}
