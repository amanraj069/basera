"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Minus, Plus, Crosshair } from "@phosphor-icons/react";
import { ApiError, postJson } from "@/lib/api";
import { TopBar } from "@/components/TopBar";
import { PrimaryButton, SecondaryButton, TwoLine } from "@/components/Buttons";
import { ErrorState, Skeleton } from "@/components/States";
import type { Centre } from "@/components/ReportMap";

const ReportMap = dynamic(() => import("@/components/ReportMap").then((m) => m.ReportMap), {
  ssr: false,
  loading: () => <Skeleton className="h-[320px] w-full rounded-panel" />,
});

const KASHMERE_GATE: Centre = { lat: 28.6675, lng: 77.2283 };
const NOTE_MAX = 80;

const ERRORS: Record<string, string> = {
  outside: "The pin is outside Delhi. Move the map so the pin sits on the spot.",
  contact: "Take the phone number or email out of the landmark. Write only where to look.",
  rate: "This connection has sent 5 reports in the last hour. Try again later.",
  invalid: "Something in the report was not accepted. Check the count and the landmark.",
};

type Status = "editing" | "sending" | "sent";

export default function ReportPage() {
  const [centre, setCentre] = useState<Centre>(KASHMERE_GATE);
  const [flyTo, setFlyTo] = useState<Centre | null>(null);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const [people, setPeople] = useState(1);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState<string | null>(null);
  const [locError, setLocError] = useState(false);

  async function send() {
    setStatus("sending");
    setError(null);
    try {
      await postJson("/reports", {
        lat: centre.lat,
        lng: centre.lng,
        people,
        note: note.trim() || undefined,
      });
      setStatus("sent");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (ERRORS[err.code] ?? ERRORS.invalid!)
          : "The report did not send. Check the connection and send it again.",
      );
      setStatus("editing");
    }
  }

  function useMyLocation() {
    setLocError(false);
    navigator.geolocation.getCurrentPosition(
      (p) => setFlyTo({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setLocError(true),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <>
      <TopBar />
      <main className="mx-auto flex max-w-[560px] flex-col gap-8 px-4 pt-10 pb-20">
        <h1 className="flex flex-col">
          <span lang="hi" className="type-title font-sans">
            बाहर सो रहे व्यक्ति की सूचना दें
          </span>
          <span className="type-body text-text-2">Report someone outside</span>
        </h1>

        {status === "sent" ? (
          <section className="flex flex-col gap-4" data-testid="report-sent" aria-live="polite">
            <p className="flex flex-col">
              <span lang="hi">भेज दिया। रात का प्लान मंज़ूर होते ही टीम इसे देखेगी।</span>
              <span className="type-body-sm text-text-2">
                Sent. Tonight&apos;s crew sees it once the night plan is approved.
              </span>
            </p>
            <Link
              href="/"
              className="type-body-sm self-start rounded-control underline underline-offset-4"
            >
              Back to tonight
            </Link>
          </section>
        ) : (
          <form
            className="flex flex-col gap-6"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <div className="flex flex-col gap-2">
              <p className="type-body-sm text-text-2">
                Move the map until the pin sits where the person is.
              </p>
              {mapStatus === "error" ? (
                <ErrorState>
                  The map did not load. A report needs the spot on the map, so try again in a
                  minute.
                </ErrorState>
              ) : (
                <ReportMap
                  start={KASHMERE_GATE}
                  onMove={setCentre}
                  onStatus={setMapStatus}
                  flyTo={flyTo}
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={useMyLocation}
                  className="type-body-sm inline-flex min-h-11 items-center gap-2 rounded-control text-text-2 hover:text-text"
                >
                  <Crosshair size={20} aria-hidden="true" />
                  Use my location
                </button>
                <span className="type-mono text-text-2" data-testid="pin-rounded">
                  Shown to the public as {centre.lat.toFixed(2)}, {centre.lng.toFixed(2)}
                </span>
              </div>
              {locError && (
                <p role="alert" className="type-body-sm text-text-2">
                  Location was not shared. Move the map by hand instead.
                </p>
              )}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="flex flex-col pb-2">
                <span lang="hi" className="type-heading">
                  लोग
                </span>
                <span className="type-body-sm text-text-2">People</span>
              </legend>
              <div className="flex items-center gap-4">
                <SecondaryButton
                  type="button"
                  aria-label="One fewer person"
                  onClick={() => setPeople((p) => Math.max(1, p - 1))}
                  disabled={people <= 1}
                  className="w-11 px-0"
                >
                  <Minus size={20} aria-hidden="true" />
                </SecondaryButton>
                <output
                  className="num-lg min-w-12 text-center"
                  aria-live="polite"
                  data-testid="people"
                >
                  {people}
                </output>
                <SecondaryButton
                  type="button"
                  aria-label="One more person"
                  onClick={() => setPeople((p) => Math.min(10, p + 1))}
                  disabled={people >= 10}
                  className="w-11 px-0"
                >
                  <Plus size={20} aria-hidden="true" />
                </SecondaryButton>
              </div>
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="landmark" className="flex flex-col">
                <span lang="hi" className="type-heading">
                  निशानी
                </span>
                <span className="type-body-sm text-text-2">Landmark</span>
              </label>
              <input
                id="landmark"
                name="landmark"
                type="text"
                maxLength={NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="under the flyover pillar near gate 2"
                aria-describedby="landmark-help"
                className="type-body min-h-11 rounded-control border border-line-strong bg-surface px-3 text-text placeholder:text-text-2"
              />
              <p id="landmark-help" className="type-body-sm flex justify-between text-text-2">
                <span>Where to look. No names.</span>
                <span className="font-mono">
                  {note.length}/{NOTE_MAX}
                </span>
              </p>
            </div>

            {error && <ErrorState>{error}</ErrorState>}

            <div className="flex flex-col gap-3">
              <PrimaryButton
                type="submit"
                disabled={status === "sending" || mapStatus !== "ready"}
                className="self-start"
              >
                <TwoLine
                  hi={status === "sending" ? "भेज रहे हैं" : "सूचना भेजें"}
                  en={status === "sending" ? "Sending" : "Send report"}
                />
              </PrimaryButton>
              <p className="type-body-sm text-text-2">
                Only the crew sent to this spot sees the exact pin. It is deleted after 48 hours.
              </p>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
