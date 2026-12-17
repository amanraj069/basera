"use client";

import { useEffect, useRef, useState } from "react";
import { Map as MapLibre, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export interface Centre {
  lat: number;
  lng: number;
}

// The bundler copies the worker file and gives back its URL.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const KEY = process.env.NEXT_PUBLIC_MAP_KEY ?? "";
const REGION = process.env.NEXT_PUBLIC_REGION ?? "ap-south-1";

function styleUrl(dark: boolean) {
  const scheme = dark ? "Dark" : "Light";
  return `https://maps.geo.${REGION}.amazonaws.com/v2/styles/Monochrome/descriptor?key=${KEY}&color-scheme=${scheme}`;
}

const isDark = () =>
  document.documentElement.dataset.theme === "dark" ||
  (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);

// Map with a fixed pin in the centre. The visitor moves the map under it.
export function ReportMap({
  start,
  onMove,
  onStatus,
  flyTo,
}: {
  start: Centre;
  onMove: (c: Centre) => void;
  onStatus: (s: "ready" | "error") => void;
  flyTo: Centre | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!box.current || map.current) return;
    if (!KEY) {
      onStatus("error");
      return;
    }
    const m = new MapLibre({
      container: box.current,
      style: styleUrl(isDark()),
      center: [start.lng, start.lat],
      zoom: 15,
      attributionControl: { compact: true },
    });
    map.current = m;
    m.addControl(new NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      setReady(true);
      onStatus("ready");
    });
    m.on("error", (e) => {
      if (!m.loaded()) onStatus("error");
      console.warn("map", e.error?.message);
    });
    // Marks the map as drawn, so tests can wait for the tiles.
    m.on("idle", () => box.current?.setAttribute("data-idle", "true"));
    m.on("movestart", () => box.current?.setAttribute("data-idle", "false"));
    m.on("moveend", () => {
      const c = m.getCenter();
      onMove({ lat: c.lat, lng: c.lng });
    });
    return () => {
      m.remove();
      map.current = null;
    };
    // Set up once. Later moves come through flyTo.
  }, []);

  useEffect(() => {
    if (flyTo && map.current) map.current.jumpTo({ center: [flyTo.lng, flyTo.lat], zoom: 16 });
  }, [flyTo]);

  return (
    <div className="relative h-[320px] overflow-hidden rounded-panel border border-line bg-surface-sunken">
      <div ref={box} className="h-full w-full" data-testid="report-map" />
      {ready && (
        // The pin: a square in the main text colour, sitting on the centre.
        <svg
          width="24"
          height="36"
          viewBox="0 0 24 36"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full"
        >
          <rect
            x="6"
            y="6"
            width="12"
            height="12"
            fill="var(--text)"
            stroke="var(--surface)"
            strokeWidth="2"
          />
          <path d="M12 18v18" stroke="var(--text)" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}
