"use client";

import { useEffect, useRef } from "react";
import { Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { ShelterMarker, Stop } from "@/lib/night";
import { DataTag } from "./DataTag";
import { T } from "./T";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const KEY = process.env.NEXT_PUBLIC_MAP_KEY ?? "";
const REGION = process.env.NEXT_PUBLIC_REGION ?? "ap-south-1";

const isDark = () =>
  document.documentElement.dataset.theme === "dark" ||
  (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);

export interface Cluster {
  key: string;
  lat: number;
  lng: number;
  people: number;
}

// Shelters as 24px squares with free beds, stops as 16px circles with the
// head count at the rounded spot. The selected item gets a brand ring.
export function MapPanel({
  shelters,
  stops,
  selected,
  onSelect,
}: {
  shelters: ShelterMarker[];
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const markers = useRef<Marker[]>([]);

  useEffect(() => {
    if (!box.current || map.current || !KEY) return;
    const m = new MapLibre({
      container: box.current,
      style: `https://maps.geo.${REGION}.amazonaws.com/v2/styles/Monochrome/descriptor?key=${KEY}&color-scheme=${isDark() ? "Dark" : "Light"}`,
      center: [77.22, 28.64],
      zoom: 12,
      attributionControl: { compact: true },
    });
    m.addControl(new NavigationControl({ showCompass: false }), "top-right");
    m.on("idle", () => box.current?.setAttribute("data-idle", "true"));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];
    const ring = (on: boolean) => (on ? "0 0 0 2px var(--brand)" : "none");

    // Only shelters that take reports and have beds tonight, to keep the map readable.
    const shown = shelters.filter(
      (s) =>
        (s.purpose === "General" && (s.freeBeds ?? 0) > 0) ||
        stops.some((x) => x.shelter?.code === s.code),
    );
    for (const s of shown) {
      const el = document.createElement("button");
      const key = `shelter-${s.code}`;
      el.type = "button";
      el.setAttribute(
        "aria-label",
        `${s.name}, ${s.freeBeds ?? "unknown"} free beds, ${s.freeBedsTag}`,
      );
      el.textContent = String(s.freeBeds ?? "?");
      el.style.cssText = `width:24px;height:24px;border-radius:4px;background:var(--surface);border:1px solid var(--line-strong);color:var(--text);font:500 11px/22px var(--font-mono);text-align:center;box-shadow:${ring(selected === key)}`;
      el.onclick = () => onSelect(key);
      markers.current.push(new Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
    }
    for (const s of stops.filter((x) => !x.revisit)) {
      const el = document.createElement("button");
      const key = `${s.van}.${s.stop}`;
      el.type = "button";
      el.setAttribute("aria-label", `Stop ${key}, ${s.people} people`);
      el.textContent = String(s.people);
      el.style.cssText = `width:16px;height:16px;border-radius:50%;background:var(--text);color:var(--surface);font:500 10px/16px var(--font-mono);text-align:center;box-shadow:${ring(selected === key)}`;
      el.onclick = () => onSelect(key);
      markers.current.push(new Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
    }
  }, [shelters, stops, selected, onSelect]);

  return (
    <div
      className="relative h-full min-h-[320px] overflow-hidden bg-surface-sunken"
      data-testid="map-panel"
    >
      <div ref={box} className="h-full w-full" />
      <p className="type-body-sm absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-control bg-surface px-2.5 py-1.5 text-text-2 shadow-float">
        <T en="Squares are free beds, circles are people" hi="चौकोर खाली बिस्तर हैं, गोले लोग हैं" />
        <DataTag
          tag={shelters.some((x) => x.freeBedsTag === "LIVE") ? "LIVE" : "ESTIMATE"}
          source="Free beds are ESTIMATE unless a caretaker set tonight's number, which is LIVE. Each square's label names its tag. People are counted from tonight's reports."
        />
      </p>
    </div>
  );
}
