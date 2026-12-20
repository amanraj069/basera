"use client";

import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { ApiError, postJson } from "@/lib/api";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PrimaryButton, SecondaryButton, Spinner } from "@/components/Buttons";
import { T, W } from "@/components/T";
import { useLang, type Words } from "@/lib/lang";
import { CONTAINER } from "@/components/Page";
import { Skeleton } from "@/components/States";
import { MAP_CHIP, MAP_HEIGHT, MapLoadingChip } from "@/components/report/MapChips";
import { ReportNotes } from "@/components/report/ReportNotes";
import { ReportSent } from "@/components/report/ReportSent";
import { PhotoField } from "@/components/report/PhotoField";
import { SendSteps } from "@/components/report/SendSteps";
import type { Shrunk } from "@/lib/photo";
import type { Centre } from "@/components/ReportMap";

const ReportMap = dynamic(() => import("@/components/ReportMap").then((m) => m.ReportMap), {
  ssr: false,
  loading: () => (
    <div className={`relative ${MAP_HEIGHT}`}>
      <Skeleton className="absolute inset-0 rounded-tile" />
      <MapLoadingChip />
    </div>
  ),
});

const KASHMERE_GATE: Centre = { lat: 28.6675, lng: 77.2283 };
const NOTE_MAX = 80;

const ERRORS: Record<string, Words> = {
  outside: {
    en: "The pin is outside Delhi. Move the map so the pin sits on the spot.",
    hi: "पिन दिल्ली से बाहर है। नक्शा खिसकाइए ताकि पिन सही जगह पर आए।",
  },
  contact: {
    en: "Take the phone number or email out of the landmark. Write only where to look.",
    hi: "निशानी से फ़ोन नंबर या ईमेल हटाइए। सिर्फ़ यह लिखिए कि कहाँ देखना है।",
  },
  rate: {
    en: "This connection has sent 5 reports in the last hour. Try again later.",
    hi: "इस कनेक्शन से पिछले एक घंटे में 5 सूचनाएँ भेजी गई हैं। बाद में कोशिश करें।",
  },
  invalid: {
    en: "Something in the report was not accepted. Check the count and the landmark.",
    hi: "सूचना में कुछ स्वीकार नहीं हुआ। संख्या और निशानी जाँचिए।",
  },
  photo: {
    en: "The photo was not accepted. Remove it or pick another, then send again.",
    hi: "फ़ोटो स्वीकार नहीं हुई। उसे हटाइए या दूसरी चुनिए, फिर भेजिए।",
  },
  offline: {
    en: "The report did not send. Check the connection and send it again.",
    hi: "सूचना नहीं गई। कनेक्शन जाँचिए और फिर भेजिए।",
  },
};

type Status = "editing" | "sending" | "sent";

export default function ReportPage() {
  const [centre, setCentre] = useState<Centre>(KASHMERE_GATE);
  const [flyTo, setFlyTo] = useState<Centre | null>(null);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const [people, setPeople] = useState(1);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<Shrunk | null>(null);
  // What the server did with the photo: kept it, or dropped it because the
  // faces could not be checked.
  const [photoKept, setPhotoKept] = useState<"none" | "kept" | "dropped">("none");
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState<Words | null>(null);
  const lang = useLang();
  const [locError, setLocError] = useState(false);
  const sending = status === "sending";
  // Once the report is in, bring the confirmation into view. On a phone the
  // send button sits far below it.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status !== "sent") return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    top.current?.querySelector<HTMLElement>("[data-testid=report-sent]")?.focus({
      preventScroll: true,
    });
  }, [status]);
  const badNote = error === ERRORS.contact;
  const rounded = `${centre.lat.toFixed(2)}, ${centre.lng.toFixed(2)}`;

  async function send() {
    if (sending) return;
    setStatus("sending");
    setError(null);
    try {
      const out = await postJson<{ photo?: "none" | "kept" | "dropped" }>("/reports", {
        lat: centre.lat,
        lng: centre.lng,
        people,
        note: note.trim() || undefined,
        photo: photo?.base64,
      });
      setPhotoKept(out.photo ?? "none");
      setStatus("sent");
    } catch (err) {
      setError(err instanceof ApiError ? (ERRORS[err.code] ?? ERRORS.invalid!) : ERRORS.offline!);
      setStatus("editing");
    }
  }

  function useMyLocation() {
    setLocError(false);
    if (!navigator.geolocation) {
      setLocError(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => setFlyTo({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setLocError(true),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  // Back to a fresh form. The map mounts again, so it starts as loading.
  function another() {
    setStatus("editing");
    setPeople(1);
    setNote("");
    setPhoto(null);
    setPhotoKept("none");
    setError(null);
    setMapStatus("loading");
    setCentre(KASHMERE_GATE);
    setFlyTo(null);
    setLocError(false);
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-col sm:min-h-[calc(100dvh-65px)]">
        <header
          className={`${CONTAINER} flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pt-10 max-sm:pt-5`}
        >
          <div>
            <h1 className="type-h2 font-[300] tracking-[-0.03em]">
              <T en="Report someone outside" hi="बाहर सो रहे व्यक्ति की सूचना दें" />
            </h1>
            <p className="type-body mt-2 max-w-[38em] text-text-2">
              <T
                en="This report goes into tonight's plan."
                hi="यह सूचना आज रात की योजना में जाती है।"
              />
            </p>
          </div>
          {/* The emergency call, as a red card: full width on a phone. */}
          <a
            href="tel:112"
            className="flex items-center gap-3 rounded-panel bg-escalated-tint py-2 pr-3.5 pl-2 text-escalated shadow-[0_0_0_1px_color-mix(in_srgb,var(--escalated)_38%,transparent)] transition-[box-shadow,transform] duration-150 hover:shadow-[0_0_0_1.5px_var(--escalated)] active:scale-[0.98] max-sm:w-full sm:min-w-[320px]"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-escalated text-on-state">
              <Icon name="phone" size={16} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="type-label">
                <T en="Call 112" hi="112 पर कॉल करें" />
              </span>
              <span className="type-caption text-text-2">
                <T en="If someone looks unwell, call first" hi="अगर कोई बीमार लगे, तो पहले कॉल करें" />
              </span>
            </span>
            <Icon name="chevron-right" size={16} />
          </a>
        </header>
        <div className={`${CONTAINER} flex flex-1 flex-col pb-10 max-sm:pb-2`}>
          <div className="mt-5 grid flex-1 grid-cols-[minmax(0,1fr)_380px] items-stretch gap-5 max-lg:grid-cols-1">
            <div ref={top} className="flex min-w-0 scroll-mt-20 flex-col">
              {status === "sent" ? (
                <ReportSent
                  people={people}
                  rounded={rounded}
                  photo={photoKept}
                  onAnother={another}
                />
              ) : (
                <form
                  className="card flex flex-1 flex-col gap-3 p-3 max-sm:p-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send();
                  }}
                >
                  {mapStatus === "error" ? (
                    <div
                      role="alert"
                      className={`grid place-items-center rounded-tile bg-surface-sunken px-6 text-center shadow-[inset_0_0_0_1px_var(--line)] ${MAP_HEIGHT}`}
                    >
                      <div className="flex flex-col items-center gap-3">
                        <span className="text-text-3">
                          <Icon name="map" size={24} />
                        </span>
                        <p className="type-body-sm max-w-[30em] text-text-2">
                          <T
                            en="The map did not load. A report needs the spot on the map, so try again in a minute."
                            hi="नक्शा लोड नहीं हुआ। सूचना के लिए नक्शे पर जगह चाहिए, इसलिए एक मिनट बाद फिर कोशिश करें।"
                          />
                        </p>
                        <SecondaryButton type="button" size="sm" onClick={() => location.reload()}>
                          <Icon name="refresh" size={16} />
                          <T en="Reload" hi="फिर लोड करें" />
                        </SecondaryButton>
                      </div>
                    </div>
                  ) : (
                    <ReportMap
                      start={KASHMERE_GATE}
                      onMove={setCentre}
                      onStatus={setMapStatus}
                      flyTo={flyTo}
                      className={MAP_HEIGHT}
                    >
                      {/* Only when location was refused. Moving the map
                          to the spot needs no hint. */}
                      {locError && (
                        <p
                          role="alert"
                          className={`${MAP_CHIP} absolute top-[54px] left-2.5 max-w-[calc(100%-64px)] py-1.5 leading-tight max-sm:top-auto max-sm:bottom-[44px] max-sm:left-2 max-sm:max-w-[calc(100%-56px)]`}
                        >
                          <Icon name="info" size={16} />
                          <span>
                            <T
                              en="Location was not shared. Move the map by hand instead."
                              hi="जगह साझा नहीं हुई। नक्शा हाथ से खिसकाइए।"
                            />
                          </span>
                        </p>
                      )}
                      {/* Top left: jump to where the reporter stands. */}
                      <button
                        type="button"
                        onClick={useMyLocation}
                        className={`${MAP_CHIP} absolute top-2.5 left-2.5 transition-[color,transform] duration-150 after:absolute after:-inset-2 after:content-[''] hover:text-text active:scale-[0.97] max-sm:top-2 max-sm:left-2`}
                      >
                        <Icon name="locate" size={16} />
                        <T en="Use my location" hi="मेरी जगह लें" />
                      </button>
                      {/* Bottom left: the spot the public sees. Bottom right:
                          the service behind the map and the map data credit. */}
                      <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2 max-sm:inset-x-2 max-sm:bottom-2">
                        <span className={MAP_CHIP} data-testid="pin-rounded">
                          <Icon name="pin-rounded" size={16} />
                          <span className="max-sm:sr-only">
                            <T en="Shown to the public as" hi="सबको ऐसे दिखेगा:" />
                          </span>{" "}
                          <span className="font-mono text-text tabular-nums">{rounded}</span>
                        </span>
                        <a
                          href="https://aws.amazon.com/location/"
                          target="_blank"
                          rel="noreferrer"
                          className={`${MAP_CHIP} gap-1.5 pl-1.5`}
                        >
                          <img
                            src="/services/location.png"
                            alt=""
                            width={20}
                            height={20}
                            className="size-5 rounded-[4px] max-sm:size-3.5 max-sm:rounded-[3px]"
                          />
                          <span className="text-text max-sm:hidden">AWS</span>
                          <span className="text-text-3">© HERE</span>
                        </a>
                      </div>
                    </ReportMap>
                  )}

                  <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 px-1.5 max-sm:grid-cols-1">
                    <fieldset className="min-w-0">
                      <legend className="sr-only">
                        <T en="People" hi="लोग" />
                      </legend>
                      <div className="flex flex-col max-sm:flex-row max-sm:items-center max-sm:justify-between">
                        <span
                          aria-hidden="true"
                          className="type-label mb-1.5 block h-5 leading-5 max-sm:mb-0"
                        >
                          <T en="People" hi="लोग" />
                        </span>
                        {/* One joined control, as on the home page. */}
                        <div className="inline-flex h-11 items-stretch self-start overflow-hidden rounded-control bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] max-sm:self-auto">
                          <button
                            type="button"
                            aria-label={lang === "hi" ? "एक व्यक्ति कम" : "One fewer person"}
                            onClick={() => setPeople((p) => Math.max(1, p - 1))}
                            disabled={people <= 1 || sending}
                            className={STEP_BUTTON}
                          >
                            <Icon name="minus" size={20} />
                          </button>
                          <output
                            data-testid="people"
                            aria-live="polite"
                            className="type-heading grid w-12 place-items-center overflow-hidden border-x border-line tabular-nums"
                          >
                            <motion.span
                              key={people}
                              initial={{ y: 8, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              transition={{ duration: 0.18 }}
                              className="inline-block"
                            >
                              {people}
                            </motion.span>
                          </output>
                          <button
                            type="button"
                            aria-label={lang === "hi" ? "एक व्यक्ति और" : "One more person"}
                            onClick={() => setPeople((p) => Math.min(10, p + 1))}
                            disabled={people >= 10 || sending}
                            className={STEP_BUTTON}
                          >
                            <Icon name="plus" size={20} />
                          </button>
                        </div>
                      </div>
                      <p className="type-caption mt-1 text-text-2 max-sm:hidden">
                        <T en="1 to 10" hi="1 से 10" />
                      </p>
                    </fieldset>

                    <div className="min-w-0">
                      <label htmlFor="landmark" className="type-label block h-5 leading-5">
                        <T en="Landmark" hi="निशानी" />
                      </label>
                      <input
                        id="landmark"
                        name="landmark"
                        type="text"
                        maxLength={NOTE_MAX}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={sending}
                        placeholder={
                          lang === "hi"
                            ? "गेट 2 के पास फ़्लाईओवर के खंभे के नीचे"
                            : "under the flyover pillar near gate 2"
                        }
                        aria-describedby="landmark-help"
                        aria-invalid={badNote || undefined}
                        className={`type-body-sm mt-1.5 block h-11 w-full rounded-control bg-surface px-3.5 text-text transition-shadow duration-200 placeholder:text-text-2 focus:shadow-[0_0_0_1px_var(--brand),0_0_0_4px_var(--brand-tint)] ${
                          badNote
                            ? "shadow-[0_0_0_1px_var(--escalated)]"
                            : "shadow-[var(--highlight),0_0_0_1px_var(--line-strong)]"
                        }`}
                      />
                      <p
                        id="landmark-help"
                        className="type-caption mt-1 flex justify-between gap-3 text-text-2"
                      >
                        <span>
                          <T en="Where to look. No names." hi="कहाँ देखना है। कोई नाम नहीं।" />
                        </span>
                        <span className="font-mono tabular-nums">
                          {note.length}/{NOTE_MAX}
                        </span>
                      </p>
                    </div>
                  </div>

                  <PhotoField photo={photo} onChange={setPhoto} disabled={sending} />
                  {sending && photo && <SendSteps />}

                  {/* The promise and the send button close the form. On a phone
                      the button comes first and the promise sits under it. */}
                  <div className="flex items-center justify-between gap-4 px-1.5 pb-1 max-sm:flex-col-reverse max-sm:items-stretch max-sm:gap-2 max-sm:px-0">
                    <p className="type-caption inline-flex items-center gap-1.5 text-text-2 max-sm:justify-center">
                      <Icon name="gone-48h" size={16} />
                      {mapStatus === "loading" ? (
                        <T en="Waiting for the map" hi="नक्शे का इंतज़ार" />
                      ) : (
                        <T
                          en="The report, its note and its photo are gone in 48 hours"
                          hi="सूचना, उसका नोट और फ़ोटो 48 घंटे में मिट जाते हैं"
                        />
                      )}
                    </p>
                    <PrimaryButton
                      type="submit"
                      disabled={status === "sending" || mapStatus !== "ready"}
                      className="max-sm:h-12 max-sm:w-full"
                    >
                      {sending ? (
                        <>
                          <Spinner />
                          <T fixed en="Sending" hi="भेज रहे हैं" />
                        </>
                      ) : (
                        <>
                          <T en="Send report" hi="सूचना भेजें" />
                          <Icon name="send" size={16} />
                        </>
                      )}
                    </PrimaryButton>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-control bg-surface-sunken px-3.5 py-2.5 shadow-[inset_0_0_0_1px_var(--line)]"
                    >
                      <span className="mt-[3px] shrink-0 text-escalated">
                        <Icon name="info" size={16} />
                      </span>
                      <p className="type-body-sm text-text">
                        <W w={error} />
                      </p>
                    </div>
                  )}
                </form>
              )}
            </div>
            <ReportNotes />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// The minus and plus halves of the people control. The outline sits inside
// because the joined control clips its edges.
const STEP_BUTTON =
  "grid w-11 place-items-center text-text-2 transition-[background-color,color,transform] duration-150 hover:bg-[color-mix(in_srgb,var(--text)_6%,transparent)] hover:text-text focus-visible:outline-offset-[-2px] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40";
