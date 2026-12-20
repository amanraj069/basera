"use client";

import { useEffect, useRef, useState } from "react";
import { Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { OfficerReport, ShelterMarker, Stop, Van } from "@/lib/night";
import { ReportCallout } from "./control/ReportCallout";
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
// A report that is not in a plan yet shows as a dashed ring about 1 km wide,
// because the officer only ever gets the rounded spot.
const SHELTER_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v8.5A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5V10"/><rect x="8.5" y="14.5" width="7" height="3" rx="1" fill="currentColor" stroke="none"/></svg>';

export function MapPanel({
  shelters,
  stops,
  selected,
  onSelect,
  reports = [],
  focus = null,
  onFocus,
  vans = [],
}: {
  shelters: ShelterMarker[];
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
  // Tonight's reports at their rounded spots, and the one being looked at.
  reports?: OfficerReport[];
  focus?: string | null;
  onFocus?: (id: string | null) => void;
  // Tonight's vans, each with the road it drives once the plan is built.
  vans?: Van[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const markers = useRef<Marker[]>([]);
  // No map key, or the map style did not load. Say so, never a blank box.
  const [failed, setFailed] = useState(!KEY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!box.current || map.current || !KEY) return;
    const m = new MapLibre({
      container: box.current,
      style: `https://maps.geo.${REGION}.amazonaws.com/v2/styles/Monochrome/descriptor?key=${KEY}&color-scheme=${isDark() ? "Dark" : "Light"}`,
      center: [77.22, 28.64],
      zoom: 12,
      // The map credit is drawn below, beside the service that serves the map.
      attributionControl: false,
    });
    m.addControl(new NavigationControl({ showCompass: false }), "top-right");
    m.on("idle", () => box.current?.setAttribute("data-idle", "true"));
    m.on("error", () => {
      if (!m.loaded()) setFailed(true);
    });
    m.on("load", () => {
      setFailed(false);
      setReady(true);
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // Each van's road, drawn under the markers in the van's own colour.
  const routeMarks = useRef<Marker[]>([]);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const css = getComputedStyle(document.documentElement);
    const drawn = vans.filter((v) => v.route && v.route.line.length > 1);
    for (const id of m.getStyle().layers.map((l) => l.id)) {
      if (id.startsWith("van-route-")) m.removeLayer(id);
    }
    for (const id of Object.keys(m.getStyle().sources)) {
      if (id.startsWith("van-route-")) m.removeSource(id);
    }
    routeMarks.current.forEach((mk) => mk.remove());
    routeMarks.current = [];
    for (const v of drawn) {
      const id = `van-route-${v.van}`;
      const colour = vanColour(css, v.van);
      m.addSource(id, {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: v.route!.line },
        },
      });
      // A light casing under the line keeps it readable on the grey map.
      m.addLayer({
        id: `${id}-casing`,
        type: "line",
        source: id,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": css.getPropertyValue("--surface").trim(), "line-width": 6 },
      });
      m.addLayer({
        id,
        type: "line",
        source: id,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": colour, "line-width": 3 },
      });
      // Where the van starts: its base shelter.
      const el = document.createElement("span");
      el.setAttribute("aria-label", `Van ${v.van} leaves from ${v.route!.base.name}`);
      el.textContent = `Van ${v.van}`;
      el.style.cssText = `padding:0 6px;height:18px;border-radius:9px;background:${colour};color:#fff;font:600 10.5px/18px var(--font-sans);white-space:nowrap;box-shadow:0 0 0 2px var(--surface)`;
      const [lng, lat] = v.route!.line[0]!;
      routeMarks.current.push(
        new Marker({ element: el, anchor: "bottom", offset: [0, -16] })
          .setLngLat([lng, lat])
          .addTo(m),
      );
    }
    // Fit the routes the first time they appear.
    const all = drawn.flatMap((v) => v.route!.line);
    if (all.length > 1 && !fitted.current) {
      fitted.current = true;
      const lngs = all.map((p) => p[0]);
      const lats = all.map((p) => p[1]);
      m.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: { top: 120, bottom: 70, left: 60, right: 60 }, maxZoom: 14, duration: 600 },
      );
    }
    if (all.length === 0) fitted.current = false;
  }, [vans, ready]);
  const fitted = useRef(false);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];

    // Only shelters that take reports and have beds tonight, to keep the map readable.
    const shown = shelters.filter(
      (s) =>
        (s.purpose === "General" && (s.freeBeds ?? 0) > 0) ||
        stops.some((x) => x.shelter?.code === s.code),
    );
    // Tonight's shelters first, then the ones with the most free beds.
    const inPlan = (code: string) => stops.some((x) => x.shelter?.code === code);
    shown.sort(
      (a, b) =>
        Number(inPlan(b.code)) - Number(inPlan(a.code)) || (b.freeBeds ?? 0) - (a.freeBeds ?? 0),
    );
    const houses: { el: HTMLElement; at: [number, number]; keep: boolean }[] = [];
    for (const s of shown) {
      const el = document.createElement("button");
      const key = `shelter-${s.code}`;
      el.type = "button";
      el.setAttribute(
        "aria-label",
        `${s.name}, ${s.freeBeds ?? "unknown"} free beds, ${s.freeBedsTag}`,
      );
      // The shelter icon from the house set, with tonight's free beds in a chip.
      el.innerHTML = `${SHELTER_SVG}${
        s.freeBeds == null
          ? ""
          : `<span style="position:absolute;top:-8px;right:-10px;min-width:18px;height:16px;padding:0 4px;border-radius:4px;background:var(--text);color:var(--surface);font:500 10px/16px var(--font-mono);text-align:center">${s.freeBeds}</span>`
      }`;
      el.style.cssText = `display:grid;place-items:center;width:28px;height:28px;border-radius:6px;background:var(--surface);border:1px solid var(--line-strong);color:var(--text-2);box-shadow:${selected === key ? "0 0 0 2px var(--bg),0 0 0 4px var(--brand)" : "var(--sh-xs)"}`;
      el.onclick = () => onSelect(key);
      markers.current.push(new Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
      houses.push({ el, at: [s.lng, s.lat], keep: inPlan(s.code) || selected === key });
    }
    // Delhi has far more shelters than fit on one screen. Zoomed out, a
    // shelter that would sit on top of one already drawn joins it: that
    // marker then stands for the group, with a small chip saying how many
    // more shelters it holds. Zooming in opens the group. No shelter is
    // ever dropped from the map.
    const thin = () => {
      const drawn: { x: number; y: number; el: HTMLElement; more: number }[] = [];
      for (const h of houses) {
        const pt = m.project(h.at);
        const host = h.keep
          ? undefined
          : drawn.find((d) => Math.hypot(d.x - pt.x, d.y - pt.y) < 46);
        h.el.style.visibility = host ? "hidden" : "visible";
        if (host) host.more += 1;
        else drawn.push({ ...pt, el: h.el, more: 0 });
      }
      for (const d of drawn) {
        let chip = d.el.querySelector<HTMLElement>("[data-more]");
        if (!d.more) {
          chip?.remove();
          continue;
        }
        if (!chip) {
          chip = document.createElement("span");
          chip.dataset.more = "";
          chip.style.cssText =
            "position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);height:14px;padding:0 4px;border-radius:7px;background:var(--brand);color:var(--on-brand,#fff);font:600 9.5px/14px var(--font-mono);white-space:nowrap;box-shadow:0 0 0 1.5px var(--surface)";
          d.el.appendChild(chip);
        }
        chip.textContent = `+${d.more}`;
        chip.title = `${d.more} more shelters here. Zoom in to see them.`;
      }
    };
    thin();
    m.on("zoomend", thin);
    for (const s of stops.filter((x) => !x.revisit)) {
      const el = document.createElement("button");
      const key = `${s.van}.${s.stop}`;
      el.type = "button";
      el.setAttribute("aria-label", `Stop ${key}, ${s.people} people`);
      el.textContent = String(s.people);
      el.style.cssText = `width:22px;height:22px;border-radius:50%;background:var(--text);color:var(--surface);font:500 11px/22px var(--font-mono);text-align:center;box-shadow:0 0 0 2px var(--surface)${selected === key ? ",0 0 0 4px var(--brand)" : ""}`;
      el.onclick = () => onSelect(key);
      markers.current.push(new Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
    }
    // Reports waiting for a plan, and the one the officer picked.
    for (const r of reports.filter((x) => x.id && (!x.planned || x.id === focus))) {
      const on = r.id === focus;
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute(
        "aria-label",
        `Report, ${r.people} ${r.people === 1 ? "person" : "people"}, area ${r.lat.toFixed(2)}, ${r.lng.toFixed(2)}`,
      );
      el.dataset.testid = "report-marker";
      el.textContent = String(r.people);
      el.style.cssText = `width:${on ? 44 : 30}px;height:${on ? 44 : 30}px;border-radius:50%;background:color-mix(in srgb,var(--brand) ${on ? 22 : 12}%,transparent);border:1.5px dashed var(--brand);color:var(--text);font:600 12px/1 var(--font-mono);display:grid;place-items:center;transition:width .2s,height .2s${on ? ";box-shadow:0 0 0 4px color-mix(in srgb,var(--brand) 18%,transparent)" : ""}`;
      el.onclick = () => onFocus?.(r.id!);
      markers.current.push(new Marker({ element: el }).setLngLat([r.lng, r.lat]).addTo(m));
    }
    return () => {
      m.off("zoomend", thin);
    };
  }, [shelters, stops, selected, onSelect, reports, focus, onFocus]);

  // The picked report opens a box above its spot. The box is always the
  // same size, follows the spot as the map moves, and is held inside the
  // map's own area, so zooming or dragging never pushes it past the edge.
  const callout = useRef<HTMLDivElement>(null);
  const picked = reports.find((x) => x.id === focus);
  const at = picked ? `${picked.lat},${picked.lng}` : "";
  useEffect(() => {
    const m = map.current;
    const el = callout.current;
    if (!at || !m || !el) return;
    const [lat, lng] = at.split(",").map(Number);
    const place = () => {
      const pin = m.project([lng!, lat!]);
      const area = m.getContainer();
      // Full size from zoom 13.5 up, and smaller step by step when zoomed out.
      const k = Math.max(0.5, Math.min(1, 1 - (13.5 - m.getZoom()) * 0.16));
      const [w, h] = [el.offsetWidth * k, el.offsetHeight * k];
      const edge = 8;
      const hold = (v: number, max: number) => Math.max(edge, Math.min(v, max));
      const x = hold(pin.x - w / 2, area.clientWidth - w - edge);
      const above = pin.y - 30 - h;
      const y = hold(above, area.clientHeight - h - edge);
      el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) scale(${k.toFixed(3)})`;
      el.dataset.small = k < 0.99 ? "yes" : "no";
      // The tail points at the spot only while the box really sits above it.
      const tail = pin.x - x;
      const points = Math.abs(above - y) < 1 && tail > 18 && tail < w - 18;
      el.dataset.tail = points ? "on" : "off";
      el.style.setProperty("--tail", `${Math.round(tail / k)}px`);
    };
    place();
    m.on("move", place);
    const size = new ResizeObserver(place);
    size.observe(el);
    size.observe(m.getContainer());
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const room = Math.max(0, m.getContainer().clientHeight / 2 - 36);
    m.flyTo({ center: [lng!, lat!], zoom: 14, offset: [0, room], duration: still ? 0 : 900 });
    // On a phone the map sits above the list, so bring it into view.
    m.getContainer().scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    return () => {
      m.off("move", place);
      size.disconnect();
    };
    // Only when the pick changes, not on every refresh of the list.
  }, [focus, at]);

  return (
    <div
      className="relative h-full min-h-[320px] overflow-hidden bg-surface-sunken"
      data-testid="map-panel"
    >
      <div ref={box} className="h-full w-full" />
      {picked && (
        <div
          ref={callout}
          className="group absolute top-0 left-0 z-[6] origin-top-left will-change-transform data-[small=yes]:cursor-zoom-in"
          // A small box grows back to full size when it is clicked.
          onClick={(e) => {
            const m = map.current;
            if (!m || e.currentTarget.dataset.small !== "yes") return;
            if ((e.target as HTMLElement).closest("button, a")) return;
            const room = Math.max(0, m.getContainer().clientHeight / 2 - 36);
            m.flyTo({
              center: [picked.lng, picked.lat],
              zoom: 14,
              offset: [0, room],
              duration: 600,
            });
          }}
        >
          <ReportCallout report={picked} onClose={() => onFocus?.(null)} />
        </div>
      )}
      {failed && (
        <p
          role="status"
          data-testid="map-failed"
          className="type-body-sm absolute inset-0 z-10 grid place-items-center bg-surface-sunken px-6 text-center text-text-2"
        >
          <T
            en="The map did not load. Every stop is still in the list."
            hi="नक्शा लोड नहीं हुआ। हर स्टॉप सूची में अब भी है।"
          />
        </p>
      )}
      {/* The key, top left: each mark drawn as it looks on the map. */}
      <div className="type-caption absolute top-3 left-3 z-10 flex flex-col gap-1.5 rounded-control bg-surface px-3 py-2.5 text-text-2 shadow-md">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3.5 rounded-[4px] border border-line-strong bg-surface"
          />
          <T en="Shelter, with free beds" hi="आश्रय, खाली बिस्तर के साथ" />
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3.5 rounded-full bg-text" />
          <T en="People at a stop" hi="स्टॉप पर लोग" />
        </span>
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3.5 rounded-full border-[1.5px] border-dashed border-brand bg-brand/10"
          />
          <T en="Report waiting" hi="इंतज़ार में सूचना" />
        </span>
        {vans.some((v) => v.route) && (
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="h-[3px] w-3.5 rounded-full bg-brand" />
            <T en="Van route, by road" hi="वैन का रास्ता, सड़क से" />
          </span>
        )}
        <DataTag
          tag={shelters.some((x) => x.freeBedsTag === "LIVE") ? "LIVE" : "ESTIMATE"}
          source="Free beds are ESTIMATE unless a caretaker set tonight's number, which is LIVE. Each square's label names its tag. People are counted from tonight's reports."
        />
      </div>
      {/* The service behind the map, and the map data credit. */}
      <a
        href="https://aws.amazon.com/location/"
        target="_blank"
        rel="noreferrer"
        className="group type-caption absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-control bg-surface py-1.5 pr-3 pl-1.5 text-text-2 shadow-md transition-colors hover:text-text"
      >
        <img
          src="/services/location.png"
          alt=""
          width={20}
          height={20}
          className="size-5 rounded-[4px]"
        />
        <span className="text-text">AWS</span>
        <span className="text-text-3">© HERE</span>
      </a>
    </div>
  );
}

// Van 1 in the brand blue, van 2 in the waiting indigo: two colours the
// design already has, far enough apart to tell the lines apart.
function vanColour(css: CSSStyleDeclaration, van: number) {
  return css.getPropertyValue(van % 2 === 1 ? "--brand" : "--waiting").trim() || "#1f5f8b";
}
