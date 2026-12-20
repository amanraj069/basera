"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { OfficerReport, ShelterMarker, Stop, Van } from "@/lib/night";
import { followTheme, hasMapKey, mapStyle } from "@/lib/map-style";
import { vanAt, vanLegs } from "@/lib/vans";
import { ReportCallout } from "./control/ReportCallout";
import { DataTag } from "./DataTag";
import { T } from "./T";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

export interface Cluster {
  key: string;
  lat: number;
  lng: number;
  people: number;
}

// Shelters are chips with a house and tonight's free beds. Stops are dark
// circles with the head count at the rounded spot. Vans are chips in their
// own colour. A report not in a plan yet is a dashed ring about 1 km wide,
// because the officer only ever gets the rounded spot.
const icon = (body: string) =>
  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const HOUSE = icon(
  '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v8.5A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5V10"/><rect x="8.5" y="14.5" width="7" height="3" rx="1" fill="currentColor" stroke="none"/>',
);
const VAN = icon(
  '<path d="M5 17H3.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1H15l4.5 5h.5a1.5 1.5 0 0 1 1.5 1.5V16a1 1 0 0 1-1 1h-1M9 17h6"/><path d="M15 7v5h4.5"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
);

export function MapPanel({
  shelters,
  stops,
  selected,
  onSelect,
  reports = [],
  focus = null,
  onFocus,
  vans = [],
  van = null,
  onVan,
  overlay,
}: {
  shelters: ShelterMarker[];
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
  // Tonight's reports at their rounded spots, and the one being looked at.
  reports?: OfficerReport[];
  focus?: string | null;
  onFocus?: (id: string | null) => void;
  // Tonight's vans, each with the road it drives once the plan is built,
  // and the van the officer is following.
  vans?: Van[];
  van?: number | null;
  onVan?: (van: number | null) => void;
  // A page's own box for the top left corner. The key sits under it.
  overlay?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const markers = useRef<Marker[]>([]);
  // No map key, or the map style did not load. Say so, never a blank box.
  const [failed, setFailed] = useState(!hasMapKey);
  // Counts each style load, so the roads are drawn again after a theme swap.
  const [styled, setStyled] = useState(0);

  useEffect(() => {
    if (!box.current || map.current || !hasMapKey) return;
    const m = new MapLibre({
      container: box.current,
      style: mapStyle(),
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
    m.on("style.load", () => {
      setFailed(false);
      setStyled((n) => n + 1);
    });
    const stop = followTheme(m);
    map.current = m;
    return () => {
      stop();
      m.remove();
      map.current = null;
    };
  }, []);

  // Each van's road in the van's own colour, under the markers. The van
  // being followed is drawn thicker and the others fade.
  const fitted = useRef(false);
  useEffect(() => {
    const m = map.current;
    if (!m || styled === 0) return;
    const css = getComputedStyle(document.documentElement);
    const drawn = vans.filter((v) => v.route && v.route.line.length > 1);
    for (const id of m.getStyle().layers.map((l) => l.id)) {
      if (id.startsWith("van-route-")) m.removeLayer(id);
    }
    for (const id of Object.keys(m.getStyle().sources)) {
      if (id.startsWith("van-route-")) m.removeSource(id);
    }
    for (const v of drawn) {
      const id = `van-route-${v.van}`;
      const on = van === null || van === v.van;
      m.addSource(id, {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: v.route!.line },
        },
      });
      // A casing in the map's ground colour keeps the line readable.
      m.addLayer({
        id: `${id}-casing`,
        type: "line",
        source: id,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": css.getPropertyValue("--surface").trim(),
          "line-width": van === v.van ? 9 : 7,
          "line-opacity": on ? 1 : 0.4,
        },
      });
      m.addLayer({
        id,
        type: "line",
        source: id,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": vanColour(css, v.van),
          "line-width": van === v.van ? 5 : 3.5,
          "line-opacity": on ? 1 : 0.3,
        },
      });
    }
    // Fit the roads the first time they appear, and the followed van's road.
    const lines = drawn.filter((v) => van === null || v.van === van).flatMap((v) => v.route!.line);
    if (lines.length > 1 && (!fitted.current || van !== null)) {
      fitted.current = true;
      const lngs = lines.map((p) => p[0]);
      const lats = lines.map((p) => p[1]);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      m.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        {
          padding: { top: 56, bottom: 72, left: 48, right: 64 },
          maxZoom: 14,
          duration: still ? 0 : 600,
        },
      );
    }
    if (drawn.length === 0) fitted.current = false;
  }, [vans, van, styled]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];

    const css = getComputedStyle(document.documentElement);
    // Shelters that take reports and have beds tonight, and every shelter in
    // the plan or a van's start, so the map stays readable.
    const inPlan = (code: string) =>
      stops.some((x) => x.shelter?.code === code) || vans.some((v) => v.route?.base.code === code);
    const shown = shelters.filter(
      (s) => (s.purpose === "General" && (s.freeBeds ?? 0) > 0) || inPlan(s.code),
    );
    // Tonight's shelters first, then the ones with the most free beds.
    shown.sort(
      (a, b) =>
        Number(inPlan(b.code)) - Number(inPlan(a.code)) || (b.freeBeds ?? 0) - (a.freeBeds ?? 0),
    );
    const houses: { el: HTMLElement; at: [number, number]; keep: boolean }[] = [];
    for (const s of shown) {
      const el = document.createElement("button");
      const key = `shelter-${s.code}`;
      const planned = inPlan(s.code);
      const ring =
        selected === key
          ? "0 0 0 2px var(--bg),0 0 0 4px var(--brand)"
          : planned
            ? "0 0 0 1.5px var(--text),var(--sh-xs)"
            : "0 0 0 1px var(--line-strong),var(--sh-xs)";
      el.type = "button";
      el.dataset.testid = "shelter-marker";
      el.setAttribute(
        "aria-label",
        `${s.name}, ${s.freeBeds ?? "unknown"} free beds, ${s.freeBedsTag}`,
      );
      // The house, then tonight's free beds as a number anyone can read.
      // No position here: the map places the marker itself.
      el.innerHTML = `<span style="display:grid;place-items:center;color:${planned ? "var(--text)" : "var(--text-2)"}">${HOUSE}</span>${
        s.freeBeds == null
          ? ""
          : `<span style="font:600 12px/1 var(--font-mono);color:${s.freeBeds > 0 ? "var(--sheltered)" : "var(--text-3)"}">${s.freeBeds}</span>`
      }`;
      el.style.cssText = `display:flex;align-items:center;gap:4px;height:24px;padding:0 7px 0 5px;border-radius:7px;background:var(--surface);box-shadow:${ring};cursor:pointer`;
      el.onclick = () => onSelect(key);
      markers.current.push(new Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
      houses.push({ el, at: [s.lng, s.lat], keep: planned || selected === key });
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
          : drawn.find((d) => Math.hypot(d.x - pt.x, d.y - pt.y) < 52);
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
      el.style.cssText = `width:22px;height:22px;border-radius:50%;background:var(--text);color:var(--surface);font:500 11px/22px var(--font-mono);text-align:center;cursor:pointer;box-shadow:0 0 0 2px var(--surface)${selected === key ? ",0 0 0 4px var(--brand)" : ""}`;
      el.onclick = () => onSelect(key);
      markers.current.push(new Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
    }
    // Each van where its last step puts it: its start shelter, the stop it
    // answered at, or the shelter it dropped people at.
    for (const v of vans) {
      const at = vanAt(vanLegs(v, stops, shelters));
      if (!at) continue;
      const colour = vanColour(css, v.van);
      const halo = van === v.van ? `,0 0 0 5px color-mix(in srgb,${colour} 35%,transparent)` : "";
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.testid = "van-marker";
      el.setAttribute("aria-label", `Van ${v.van}`);
      el.setAttribute("aria-pressed", String(van === v.van));
      el.innerHTML = `${VAN}<span>${v.van}</span>`;
      el.style.cssText = `display:flex;align-items:center;gap:4px;height:24px;padding:0 8px 0 6px;border-radius:12px;background:${colour};color:#fff;font:600 12px/1 var(--font-sans);cursor:pointer;box-shadow:0 0 0 2px var(--surface),var(--sh-md)${halo}`;
      el.onclick = () => onVan?.(van === v.van ? null : v.van);
      markers.current.push(
        new Marker({ element: el, anchor: "bottom", offset: [0, -14] }).setLngLat(at).addTo(m),
      );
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
      el.style.cssText = `width:${on ? 44 : 30}px;height:${on ? 44 : 30}px;border-radius:50%;background:color-mix(in srgb,var(--brand) ${on ? 22 : 12}%,transparent);border:1.5px dashed var(--brand);color:var(--text);font:600 12px/1 var(--font-mono);display:grid;place-items:center;cursor:pointer;transition:width .2s,height .2s${on ? ";box-shadow:0 0 0 4px color-mix(in srgb,var(--brand) 18%,transparent)" : ""}`;
      el.onclick = () => onFocus?.(r.id!);
      markers.current.push(new Marker({ element: el }).setLngLat([r.lng, r.lat]).addTo(m));
    }
    return () => {
      m.off("zoomend", thin);
    };
    // A theme swap changes the colours, so the markers are drawn again.
  }, [shelters, stops, selected, onSelect, reports, focus, onFocus, vans, van, onVan, styled]);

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
    // The spot is put just below the middle, so the box above it lands in
    // the centre of the map.
    const room = Math.min(
      30 + el.offsetHeight / 2,
      Math.max(0, m.getContainer().clientHeight / 2 - 36),
    );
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
      className="relative h-full min-h-[300px] overflow-hidden bg-surface-sunken"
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
            const room = Math.min(
              30 + e.currentTarget.offsetHeight / 2,
              Math.max(0, m.getContainer().clientHeight / 2 - 36),
            );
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
      {/* Top left: the page's own box, then the key, each mark drawn as it
          looks on the map. */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[calc(100%-64px)] flex-col items-start gap-2">
        {overlay && <div className="pointer-events-auto">{overlay}</div>}
        <div className="type-caption pointer-events-auto flex flex-col gap-2 rounded-control bg-surface px-3 py-2.5 text-text-2 shadow-md max-sm:hidden">
          <p className="type-label text-text">
            <T en="Key" hi="संकेत" />
          </p>
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-[18px] min-w-[26px] items-center justify-center rounded-[5px] font-mono text-[10px] font-[600] text-sheltered shadow-[0_0_0_1px_var(--line-strong)]"
            >
              12
            </span>
            <T en="Shelter, free beds tonight" hi="आश्रय, आज रात के खाली बिस्तर" />
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="grid w-[26px] place-items-center">
              <span className="size-3.5 rounded-full bg-text" />
            </span>
            <T en="People at a stop" hi="स्टॉप पर लोग" />
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="grid w-[26px] place-items-center">
              <span className="size-3.5 rounded-full border-[1.5px] border-dashed border-brand bg-brand/10" />
            </span>
            <T en="Report, not in a plan yet" hi="सूचना, अभी योजना में नहीं" />
          </span>
          {vans.length > 0 && (
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="grid h-[18px] w-[26px] place-items-center rounded-full bg-brand text-[10px] font-[600] text-[#fff]"
              >
                1
              </span>
              <T en="Van, where its last step was" hi="वैन, आखिरी कदम की जगह" />
            </span>
          )}
          {vans.some((v) => v.route) && (
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="grid w-[26px] place-items-center">
                <span className="h-[3px] w-5 rounded-full bg-brand" />
              </span>
              <T en="Van road, by car" hi="वैन का रास्ता, सड़क से" />
            </span>
          )}
          <DataTag
            tag={shelters.some((x) => x.freeBedsTag === "LIVE") ? "LIVE" : "ESTIMATE"}
            source="Free beds are ESTIMATE unless a caretaker set tonight's number, which is LIVE. Each square's label names its tag. People are counted from tonight's reports."
          />
        </div>
      </div>
      {/* The service behind the map, and the map data credit. */}
      <a
        href="https://aws.amazon.com/location/"
        target="_blank"
        rel="noreferrer"
        className="type-caption absolute bottom-3 left-3 z-10 flex h-8 items-center gap-2 rounded-control bg-surface py-1 pr-3 pl-1.5 text-text-2 shadow-md transition-colors hover:text-text"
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

// The same colour as a CSS value, for the van cards beside the map.
export const vanTone = (van: number) => (van % 2 === 1 ? "var(--brand)" : "var(--waiting)");
