"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Map as MapLibre, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapLoadingChip } from "@/components/report/MapChips";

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
  className = "h-[320px]",
  children,
}: {
  start: Centre;
  onMove: (c: Centre) => void;
  onStatus: (s: "ready" | "error") => void;
  flyTo: Centre | null;
  className?: string;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);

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
      // The page draws the map credit itself, bottom right.
      attributionControl: false,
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
    m.on("movestart", () => {
      box.current?.setAttribute("data-idle", "false");
      setMoving(true);
    });
    m.on("moveend", () => {
      setMoving(false);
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
    <div
      className={`relative overflow-hidden rounded-tile bg-surface-sunken shadow-[inset_0_0_0_1px_var(--line)] ${className}`}
    >
      {/* The map library sets its own position on the box, so the wrapper holds the size. */}
      <div className="absolute inset-0">
        <div ref={box} className="h-full w-full" data-testid="report-map" />
      </div>
      {!ready && <MapLoadingChip />}
      {ready && (
        // The pin. Its tip is the bottom centre of the drawing, which sits on
        // the exact centre of the map. It lifts a little while the map moves.
        <svg
          width="34"
          height="40"
          viewBox="-17 -40 34 40"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full overflow-visible"
        >
          <ellipse
            cx="0"
            cy="0"
            rx="9"
            ry="2.6"
            fill="var(--text)"
            className="transition-[transform,opacity] duration-200 ease-basera"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              transform: moving ? "scale(0.75)" : "scale(1)",
              opacity: moving ? 0.1 : 0.18,
            }}
          />
          <g
            className="transition-transform duration-200 ease-basera"
            style={{ transform: moving ? "translateY(-6px)" : "translateY(0)" }}
          >
            <path
              d="M0 0 C-14 -16 -16 -30 0 -36 C16 -30 14 -16 0 0 Z"
              fill="var(--brand)"
              stroke="var(--text)"
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx="0" cy="-23" r="5" fill="var(--surface)" />
          </g>
        </svg>
      )}
      {children}
    </div>
  );
}
