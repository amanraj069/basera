"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Minus, Plus, Crosshair } from "@phosphor-icons/react";
import { ApiError, postJson } from "@/lib/api";
import { SiteHeader } from "@/components/SiteHeader";
import { PrimaryButton, SecondaryButton } from "@/components/Buttons";
import { T, W } from "@/components/T";
import { useLang, type Words } from "@/lib/lang";
import { ErrorState, Skeleton } from "@/components/States";
import type { Centre } from "@/components/ReportMap";

const ReportMap = dynamic(() => import("@/components/ReportMap").then((m) => m.ReportMap), {
  ssr: false,
  loading: () => <Skeleton className="h-[320px] w-full rounded-panel" />,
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
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState<Words | null>(null);
  const lang = useLang();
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
      setError(err instanceof ApiError ? (ERRORS[err.code] ?? ERRORS.invalid!) : ERRORS.offline!);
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
      <SiteHeader />
      <main className="mx-auto flex max-w-[640px] flex-col gap-8 px-4 pt-14 pb-20">
        <div className="flex flex-col gap-2">
          <h1 className="type-display">
            <T en="Report someone outside" hi="बाहर सो रहे व्यक्ति की सूचना दें" />
          </h1>
          <p className="type-lead text-text-2">
            <T
              en="If someone looks unwell, call 112 first. This report goes into tonight's plan."
              hi="अगर कोई बीमार लगे, तो पहले 112 पर कॉल करें। यह सूचना आज रात की योजना में जाती है।"
            />
          </p>
        </div>

        {status === "sent" ? (
          <section className="flex flex-col gap-4" data-testid="report-sent" aria-live="polite">
            <p className="card p-5">
              <T
                en="Sent. Tonight's crew sees it once the night plan is approved."
                hi="भेज दिया। रात की योजना मंज़ूर होते ही आज की क्रू इसे देखेगी।"
              />
            </p>
            <Link
              href="/tonight"
              className="type-body-sm self-start rounded-control font-[500] text-brand hover:underline"
            >
              <T en="Back to tonight" hi="आज रात पर वापस" />
            </Link>
          </section>
        ) : (
          <form
            className="card flex flex-col gap-6 p-6 max-sm:p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <div className="flex flex-col gap-2">
              <p className="type-body-sm text-text-2">
                <T
                  en="Move the map until the pin sits where the person is."
                  hi="नक्शा तब तक खिसकाइए जब तक पिन उस व्यक्ति की जगह पर न आ जाए।"
                />
              </p>
              {mapStatus === "error" ? (
                <ErrorState>
                  <T
                    en="The map did not load. A report needs the spot on the map, so try again in a minute."
                    hi="नक्शा लोड नहीं हुआ। सूचना के लिए नक्शे पर जगह चाहिए, इसलिए एक मिनट बाद फिर कोशिश करें।"
                  />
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
                  <T en="Use my location" hi="मेरी जगह लें" />
                </button>
                <span className="type-body-sm text-text-2" data-testid="pin-rounded">
                  <T en="Shown to the public as" hi="सबको ऐसे दिखेगा:" />{" "}
                  <span className="font-mono">
                    {centre.lat.toFixed(2)}, {centre.lng.toFixed(2)}
                  </span>
                </span>
              </div>
              {locError && (
                <p role="alert" className="type-body-sm text-text-2">
                  <T
                    en="Location was not shared. Move the map by hand instead."
                    hi="जगह साझा नहीं हुई। नक्शा हाथ से खिसकाइए।"
                  />
                </p>
              )}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="type-heading pb-2">
                <T en="People" hi="लोग" />
              </legend>
              <div className="flex items-center gap-4">
                <SecondaryButton
                  type="button"
                  aria-label={lang === "hi" ? "एक व्यक्ति कम" : "One fewer person"}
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
                  aria-label={lang === "hi" ? "एक व्यक्ति और" : "One more person"}
                  onClick={() => setPeople((p) => Math.min(10, p + 1))}
                  disabled={people >= 10}
                  className="w-11 px-0"
                >
                  <Plus size={20} aria-hidden="true" />
                </SecondaryButton>
              </div>
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="landmark" className="type-heading">
                <T en="Landmark" hi="निशानी" />
              </label>
              <input
                id="landmark"
                name="landmark"
                type="text"
                maxLength={NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "गेट 2 के पास फ़्लाईओवर के खंभे के नीचे"
                    : "under the flyover pillar near gate 2"
                }
                aria-describedby="landmark-help"
                className="type-body min-h-12 rounded-control border border-line-strong bg-surface px-3.5 text-text placeholder:text-text-2"
              />
              <p id="landmark-help" className="type-body-sm flex justify-between text-text-2">
                <span>
                  <T en="Where to look. No names." hi="कहाँ देखना है। कोई नाम नहीं।" />
                </span>
                <span className="font-mono">
                  {note.length}/{NOTE_MAX}
                </span>
              </p>
            </div>

            {error && (
              <ErrorState>
                <W w={error} />
              </ErrorState>
            )}

            <div className="flex flex-col gap-3">
              <PrimaryButton
                type="submit"
                disabled={status === "sending" || mapStatus !== "ready"}
                className="self-start"
              >
                {status === "sending" ? (
                  <T en="Sending" hi="भेज रहे हैं" />
                ) : (
                  <T en="Send report" hi="सूचना भेजें" />
                )}
              </PrimaryButton>
              <p className="type-body-sm text-text-2">
                <T
                  en="Only the crew sent to this spot sees the exact pin. It is deleted after 48 hours."
                  hi="सही पिन सिर्फ़ इस जगह भेजी गई क्रू देखती है। 48 घंटे बाद यह मिट जाता है।"
                />
              </p>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
