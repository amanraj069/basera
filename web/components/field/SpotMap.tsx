"use client";

import { useEffect, useRef, useState } from "react";
import { Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { T } from "@/components/T";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const KEY = process.env.NEXT_PUBLIC_MAP_KEY ?? "";
const REGION = process.env.NEXT_PUBLIC_REGION ?? "ap-south-1";

const isDark = () =>
  document.documentElement.dataset.theme === "dark" ||
  (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);

// A small map with the exact pin of one report, for the assigned crew only.
export default function SpotMap({ lat, lng }: { lat: number; lng: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(!KEY);

  useEffect(() => {
    if (!box.current || !KEY) return;
    const m = new MapLibre({
      container: box.current,
      style: `https://maps.geo.${REGION}.amazonaws.com/v2/styles/Monochrome/descriptor?key=${KEY}&color-scheme=${isDark() ? "Dark" : "Light"}`,
      center: [lng, lat],
      zoom: 16,
      attributionControl: { compact: true },
    });
    m.addControl(new NavigationControl({ showCompass: false }), "top-right");
    m.on("error", () => {
      if (!m.loaded()) setFailed(true);
    });
    m.on("load", () => setFailed(false));
    const pin = document.createElement("div");
    pin.style.cssText =
      "width:18px;height:18px;border-radius:50%;background:var(--brand);box-shadow:0 0 0 3px var(--surface),0 0 0 9px color-mix(in srgb,var(--brand) 22%,transparent)";
    new Marker({ element: pin }).setLngLat([lng, lat]).addTo(m);
    return () => m.remove();
  }, [lat, lng]);

  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden rounded-tile bg-surface-sunken shadow-[0_0_0_1px_var(--line)]"
      data-testid="spot-map"
    >
      <div ref={box} className="h-full w-full" />
      {failed && (
        <p className="type-caption absolute inset-0 grid place-items-center px-4 text-center text-text-2">
          <T
            en="The map did not load. The pin above still opens in your maps app."
            hi="नक्शा लोड नहीं हुआ। ऊपर का पिन अब भी आपके मैप ऐप में खुलता है।"
          />
        </p>
      )}
    </div>
  );
}
