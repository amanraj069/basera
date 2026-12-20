"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import useSWR from "swr";
import { ApiError, getJson, istTime, postJson } from "@/lib/api";
import {
  ITEMS,
  ITEM_NAME,
  MAX_GIFT,
  itemWords,
  km,
  stillNeeded,
  type Board,
  type Given,
  type Item,
} from "@/lib/blankets";
import { useLang, type Words } from "@/lib/lang";
import { SiteHeader } from "@/components/SiteHeader";
import { CONTAINER } from "@/components/Page";
import { T, W } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { Button, Spinner, buttonClass } from "@/components/Buttons";
import { Skeleton } from "@/components/States";
import { Icon } from "@/components/icons/Icon";
import { WarmGift } from "@/components/home/WarmGift";
import { Amount, Count, ItemGlyph, PANEL, StockBanner, Trail } from "@/components/blankets/Parts";

const SAVED = "basera-gift";

// Give a blanket or a jacket from a phone. No sign in, no app, no name.
export default function GivePage() {
  // The private code lives in the link, so the donor can keep or share it.
  const [code, setCode] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("code");
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(SAVED);
    } catch {
      // Storage can be blocked. The link still carries the code.
    }
    setCode(fromLink ?? saved);
  }, []);
  const keep = (c: string | null) => {
    try {
      if (c) window.localStorage.setItem(SAVED, c);
      else window.localStorage.removeItem(SAVED);
    } catch {
      // The code stays in the link and on screen even if it cannot be saved.
    }
    window.history.replaceState(null, "", c ? `?code=${c}` : window.location.pathname);
    setCode(c);
    // The page swaps between the form and the follow view, so start at its top.
    window.scrollTo({ top: 0 });
  };
  const { data: board } = useSWR<Board>("/blankets", getJson, { refreshInterval: 15000 });

  return (
    <div className="flex min-h-dvh flex-col max-sm:min-h-0">
      {board?.points.some((p) => p.tag === "SIMULATED") && <StockBanner />}
      <SiteHeader />
      <main className={`${CONTAINER} flex flex-1 flex-col py-8 max-sm:py-5`}>
        {code === undefined ? (
          <Skeleton className="min-h-[520px] w-full flex-1 rounded-panel" />
        ) : code ? (
          <Follow code={code} onAgain={() => keep(null)} />
        ) : (
          <GiveForm onSent={keep} />
        )}
      </main>
    </div>
  );
}

const ERRORS: Record<string, Words> = {
  rate: {
    en: "That is a few bundles from this phone in one hour. Please try again a little later.",
    hi: "इस फ़ोन से एक घंटे में कई बंडल दर्ज हो चुके हैं। थोड़ी देर बाद फिर कोशिश करें।",
  },
  other: {
    en: "That did not save. Check your connection and try again.",
    hi: "यह सेव नहीं हुआ। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
  },
};

function GiveForm({ onSent }: { onSent: (code: string) => void }) {
  const lang = useLang();
  const { data, error, mutate } = useSWR<Board>("/blankets", getJson, {
    refreshInterval: 15000,
  });
  const [item, setItem] = useState<Item>("blanket");
  const [size, setSize] = useState(1);
  const [point, setPoint] = useState<string | null>(null);
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [noLocation, setNoLocation] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState<Words | null>(null);
  // One key for this gift. A double tap or a retry on a bad network sends
  // the same key, so it can never become two bundles.
  const [key] = useState(() =>
    // randomUUID needs https. The fallback covers a phone on plain http.
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join(""),
  );

  // A visitor who tapped a shelter on the board arrives with its item and its
  // nearest collection point in the link. Both stay changeable.
  const [forCode, setForCode] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const it = q.get("item");
    if (it === "blanket" || it === "jacket") setItem(it);
    if (q.get("point")) setPoint(q.get("point"));
    setForCode(q.get("for"));
  }, []);
  const wanted = data?.needs.find((n) => n.code === forCode && n.item === item) ?? null;

  // Nearest first once the phone shares where it is. Nothing is sent.
  const points = [...(data?.points ?? [])].sort((a, b) =>
    here ? km(here, a) - km(here, b) : a.name.localeCompare(b.name),
  );
  const chosen = (points.some((p) => p.id === point) ? point : null) ?? points[0]?.id ?? null;

  function locate() {
    if (!navigator.geolocation) return setNoLocation(true);
    setLocating(true);
    setNoLocation(false);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setHere({ lat: p.coords.latitude, lng: p.coords.longitude });
        setPoint(null);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setNoLocation(true);
      },
      { timeout: 8000 },
    );
  }

  async function send() {
    if (!chosen || sending) return;
    setSending(true);
    setFailed(null);
    try {
      const out = await postJson<{ code: string }>("/blankets/give", {
        point: chosen,
        item,
        size,
        key,
      });
      onSent(out.code);
    } catch (e) {
      setFailed(e instanceof ApiError && e.code === "rate" ? ERRORS.rate! : ERRORS.other!);
      setSending(false);
    }
  }

  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)_minmax(0,520px)] items-stretch gap-12 max-lg:grid-cols-1 max-lg:grid-rows-[auto_1fr] max-lg:gap-6">
      <div className="flex flex-col">
        <p className="type-label text-text-3">
          <T en="Blanket Run" hi="कंबल सेवा" />
        </p>
        <h1 className="type-h2 mt-2 font-[300] tracking-[-0.03em]">
          <T en="Give a blanket or a jacket" hi="कंबल या जैकेट दीजिए" />
        </h1>
        <p className="type-lead mt-3 max-w-[30em] text-text-2">
          <T
            en="Tell us what you will leave and where. A volunteer carries it to a shelter that asked for it. No sign up and no name."
            hi="बताइए आप क्या और कहाँ छोड़ेंगे। एक स्वयंसेवक उसे उस रैन बसेरे तक पहुँचाएगा जिसने माँगा है। न साइन अप, न नाम।"
          />
        </p>
        <div className="grid flex-1 place-items-center py-6 max-lg:hidden">
          <WarmGift className="block h-auto w-full max-w-[440px]" />
        </div>
        <ul className="grid grid-cols-3 gap-4 border-t border-line pt-5 max-lg:hidden">
          {HOW.map((h, i) => (
            <li key={h.en} className="flex flex-col gap-1.5">
              <span className="type-caption font-[600] text-brand tabular-nums">0{i + 1}</span>
              <span className="type-body-sm text-text-2">
                <W w={h} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {error && !data ? (
        <Quiet
          title={<T en="The collection points did not load" hi="संग्रह केंद्र लोड नहीं हुए" />}
          action={
            <Button variant="secondary" onClick={() => void mutate()}>
              <Icon name="refresh" size={16} />
              <T fixed en="Try again" hi="फिर कोशिश करें" />
            </Button>
          }
        >
          <T
            en="Basera tries again every few seconds. Your blanket is still welcome, so please keep this page open."
            hi="बसेरा हर कुछ सेकंड में फिर कोशिश करता है। आपका कंबल अब भी काम आएगा, यह पेज खुला रखिए।"
          />
        </Quiet>
      ) : !data ? (
        <Skeleton className="min-h-[520px] w-full rounded-panel" />
      ) : data.points.length === 0 ? (
        <Quiet title={<T en="No collection point is open yet" hi="अभी कोई संग्रह केंद्र खुला नहीं है" />}>
          <T
            en="There is nowhere to leave a bundle right now. Please check again later tonight."
            hi="अभी बंडल छोड़ने की जगह नहीं है। आज रात थोड़ी देर बाद फिर देखें।"
          />
        </Quiet>
      ) : (
        <form
          className={`${PANEL} flex flex-col`}
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          {wanted && (
            <p
              className="type-body-sm border-b border-line bg-brand-tint px-5 py-3 text-text max-sm:px-4"
              data-testid="give-for"
            >
              <T
                en={
                  <>
                    For <span className="font-[500]">{wanted.name}</span>. The nearest collection
                    point is picked below. A volunteer carries your donation to the nearest shelter
                    that still needs it.
                  </>
                }
                hi={
                  <>
                    <span className="font-[500]">{wanted.name}</span> के लिए। सबसे पास का संग्रह केंद्र नीचे
                    चुना हुआ है। स्वयंसेवक आपका दान उस सबसे पास के रैन बसेरे तक पहुँचाते हैं जिसे अब भी ज़रूरत है।
                  </>
                }
              />
            </p>
          )}
          <fieldset className="p-5 max-sm:p-4">
            <legend className="type-label float-left mb-3 w-full">
              <T en="What will you give?" hi="आप क्या देंगे?" />
            </legend>
            <div className="clear-both grid grid-cols-2 gap-3">
              {ITEMS.map((it) => {
                const left = stillNeeded(data.needs, it);
                const on = it === item;
                return (
                  <button
                    key={it}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setItem(it)}
                    className={`flex min-h-[92px] flex-col items-start gap-2 rounded-tile p-4 text-left max-sm:min-h-0 max-sm:gap-1 max-sm:p-3 transition-[box-shadow,background-color] duration-150 ${
                      on
                        ? "bg-brand-tint shadow-[0_0_0_1.5px_var(--brand)]"
                        : "bg-surface shadow-[0_0_0_1px_var(--line-strong)] hover:bg-surface-sunken"
                    }`}
                  >
                    <ItemGlyph item={it} size={32} />
                    <span className="type-heading">
                      <W w={ITEM_NAME[it]} />
                    </span>
                    <span className="type-caption text-text-2">
                      {left > 0 ? (
                        <T
                          en={
                            <>
                              Shelters still need <span className="tabular-nums">{left}</span>
                            </>
                          }
                          hi={
                            <>
                              रैन बसेरों को <span className="tabular-nums">{left}</span> और चाहिए
                            </>
                          }
                        />
                      ) : (
                        <T en="No open ask right now" hi="अभी कोई खुली माँग नहीं" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4 border-t border-line p-5 max-sm:p-4">
            <div>
              <p className="type-label">
                <T en="How many?" hi="कितने?" />
              </p>
              <p className="type-caption mt-0.5 text-text-2">
                <T en={`1 to ${MAX_GIFT}, clean and dry`} hi={`1 से ${MAX_GIFT}, साफ़ और सूखे`} />
              </p>
            </div>
            <Count
              value={size}
              min={1}
              max={MAX_GIFT}
              onChange={setSize}
              disabled={sending}
              label={{ en: "How many", hi: "कितने" }}
              testid="gift-size"
            />
          </div>

          <fieldset className="flex-1 border-t border-line p-5 max-sm:p-4">
            <legend className="float-left mb-3 flex w-full items-center justify-between gap-3">
              <span className="type-label">
                <T en="Where will you leave it?" hi="आप इसे कहाँ छोड़ेंगे?" />
              </span>
              <button
                type="button"
                onClick={locate}
                disabled={locating}
                className="type-label inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover"
              >
                {locating ? <Spinner /> : <Icon name="locate" size={16} />}
                <T fixed start en="Nearest to me" hi="मेरे सबसे पास" />
              </button>
            </legend>
            {noLocation && (
              <p role="status" className="type-caption clear-both mb-3 text-text-2">
                <T
                  en="Location was not shared. Pick a point from the list."
                  hi="लोकेशन साझा नहीं हुई। सूची से कोई जगह चुनें।"
                />
              </p>
            )}
            <div className="clear-both flex flex-col gap-2" role="radiogroup">
              {points.map((p) => {
                const on = p.id === chosen;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPoint(p.id)}
                    className={`flex min-h-14 items-center gap-3 rounded-tile px-4 py-2.5 text-left transition-[box-shadow,background-color] duration-150 ${
                      on
                        ? "bg-brand-tint shadow-[0_0_0_1.5px_var(--brand)]"
                        : "bg-surface shadow-[0_0_0_1px_var(--line-strong)] hover:bg-surface-sunken"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`grid size-5 shrink-0 place-items-center rounded-full ${
                        on ? "bg-brand" : "shadow-[inset_0_0_0_1.5px_var(--line-strong)]"
                      }`}
                    >
                      {on && <span className="size-2 rounded-full bg-surface" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="type-body-sm font-[500]">
                        <T en={p.name} hi={p.nameHi} />
                      </span>
                      <span className="type-caption truncate text-text-2">{p.landmark}</span>
                    </span>
                    {here && (
                      <span className="type-caption whitespace-nowrap text-text-3 tabular-nums">
                        {km(here, p).toFixed(1)} km
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="type-caption mt-3 text-text-3">
              <T
                en="Your location only sorts this list on your phone. It is never sent or stored."
                hi="आपकी जगह सिर्फ़ आपके फ़ोन पर यह सूची छाँटती है। इसे कभी भेजा या रखा नहीं जाता।"
              />
            </p>
          </fieldset>

          <div className="flex flex-col gap-3 border-t border-line p-5 max-sm:p-4">
            {failed && (
              <p role="alert" className="type-body-sm text-text">
                <W w={failed} />
              </p>
            )}
            <Button type="submit" size="lg" disabled={sending || !chosen} className="w-full">
              {sending && <Spinner />}
              <T
                fixed
                en={`I will leave ${size} ${itemWords(item, size).en} there`}
                hi={`मैं ${size} ${itemWords(item, size).hi} वहाँ छोड़ूँगा`}
              />
              {!sending && <Arrow />}
            </Button>
            <p className="type-caption text-center text-text-3" lang={lang}>
              <T
                en="You get a private link to follow your bundle to the shelter."
                hi="आपको एक निजी लिंक मिलेगा जिससे आप अपने बंडल को रैन बसेरे तक देख सकेंगे।"
              />
            </p>
          </div>
        </form>
      )}
    </div>
  );
}

const HOW: Words[] = [
  { en: "Leave it at a collection point", hi: "इसे संग्रह केंद्र पर छोड़िए" },
  { en: "A volunteer claims and carries it", hi: "एक स्वयंसेवक इसे लेकर पहुँचाता है" },
  { en: "Your link shows the shelter it reached", hi: "आपका लिंक बताता है यह कहाँ पहुँचा" },
];

// A full height panel for the moments with nothing to fill in.
function Quiet({
  title,
  children,
  action,
}: {
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className={`${PANEL} flex min-h-[360px] flex-col items-center justify-center gap-3 p-8 text-center`}
    >
      <span className="grid size-12 place-items-center rounded-full bg-surface-sunken text-text-2 shadow-[0_0_0_1px_var(--line)]">
        <Icon name="info" size={20} />
      </span>
      <h2 className="type-title text-balance">{title}</h2>
      <p className="type-body-sm max-w-[30em] text-text-2">{children}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

const STEPS: Words[] = [
  { en: "Waiting", hi: "इंतज़ार में" },
  { en: "On the way", hi: "रास्ते में" },
  { en: "Delivered", hi: "पहुँच गया" },
];

// Where the donor's own bundle is now, by the private code in the link.
function Follow({ code, onAgain }: { code: string; onAgain: () => void }) {
  const { data, error } = useSWR<Given>(`/blankets/given?code=${code}`, getJson, {
    refreshInterval: 5000,
    shouldRetryOnError: false,
  });
  const [copied, setCopied] = useState(false);
  const gone = error instanceof ApiError && error.status === 404;
  const at = !data
    ? 0
    : data.status === "DELIVERED"
      ? 3
      : data.status === "CLAIMED" || data.status === "PICKED_UP"
        ? 1
        : 0;

  return (
    <div
      className={`${PANEL} m-auto flex w-full max-w-[560px] flex-col max-sm:m-0`}
      data-testid="follow"
    >
      <div className="flex flex-col items-center gap-2 p-6 text-center max-sm:gap-1.5 max-sm:px-4 max-sm:pt-3 max-sm:pb-4">
        <WarmGift className="h-auto w-[240px] max-sm:w-[148px]" />
        {gone ? (
          <>
            <h1 className="type-title">
              <T en="This link has no bundle" hi="इस लिंक पर कोई बंडल नहीं है" />
            </h1>
            <p className="type-body-sm max-w-[34em] text-text-2">
              <T
                en="The code may be mistyped, or the bundle was cleared. You can give another one."
                hi="कोड शायद गलत है, या बंडल हटा दिया गया। आप एक और दे सकते हैं।"
              />
            </p>
          </>
        ) : error && !data ? (
          <p role="alert" className="type-body-sm text-text-2">
            <T
              en="Your bundle did not load. Check your connection and open this link again."
              hi="आपका बंडल लोड नहीं हुआ। अपना कनेक्शन जाँचें और यह लिंक फिर खोलें।"
            />
          </p>
        ) : !data ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <>
            <h1 className="type-title text-balance" data-testid="follow-title">
              {data.status === "DELIVERED" ? (
                <T
                  en={
                    <>
                      Your <Amount item={data.item} n={data.size} /> reached {data.dropName}
                      {data.deliveredAt ? ` at ${istTime(data.deliveredAt)}` : ""}.
                    </>
                  }
                  hi={
                    <>
                      आपके <Amount item={data.item} n={data.size} /> {data.dropName} पहुँच गए
                      {data.deliveredAt ? `, ${istTime(data.deliveredAt)} बजे` : ""}।
                    </>
                  }
                />
              ) : data.status === "MISSING" ? (
                <T
                  en="A volunteer could not find your bundle at the collection point."
                  hi="स्वयंसेवक को संग्रह केंद्र पर आपका बंडल नहीं मिला।"
                />
              ) : at === 1 ? (
                <T
                  en={
                    <>
                      A volunteer is taking your <Amount item={data.item} n={data.size} /> to{" "}
                      {data.dropName}.
                    </>
                  }
                  hi={
                    <>
                      एक स्वयंसेवक आपके <Amount item={data.item} n={data.size} /> {data.dropName} ले जा
                      रहा है।
                    </>
                  }
                />
              ) : (
                <T
                  en={
                    <>
                      Thank you. Leave your <Amount item={data.item} n={data.size} /> at{" "}
                      {data.pointName}.
                    </>
                  }
                  hi={
                    <>
                      धन्यवाद। अपने <Amount item={data.item} n={data.size} /> {data.pointName} पर छोड़
                      दीजिए।
                    </>
                  }
                />
              )}
            </h1>
            {data.status === "AVAILABLE" && (
              <p className="type-body-sm max-w-[34em] text-text-2">
                <T
                  en="It is on the board now. A volunteer will claim it and carry it to a shelter that asked."
                  hi="यह अब बोर्ड पर है। कोई स्वयंसेवक इसे लेकर उस रैन बसेरे तक पहुँचाएगा जिसने माँगा है।"
                />
              </p>
            )}
            {data.status === "MISSING" && (
              <p className="type-body-sm max-w-[34em] text-text-2">
                <T
                  en="If you have not left it yet, you can list it again when you do."
                  hi="अगर आपने अभी तक नहीं छोड़ा है, तो छोड़ते समय इसे फिर दर्ज कर सकते हैं।"
                />
              </p>
            )}
          </>
        )}
      </div>
      {data && data.status !== "MISSING" && (
        <div className="border-t border-line px-4 py-5 max-sm:py-3.5">
          <Trail at={at} steps={STEPS} />
        </div>
      )}
      <div className="flex flex-col gap-3 border-t border-line p-5 max-sm:gap-2.5 max-sm:p-4">
        {!gone && (
          <button
            type="button"
            className={`${buttonClass("secondary", "lg")} w-full max-sm:h-11`}
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2500);
              });
            }}
          >
            <Icon name={copied ? "check" : "external"} size={16} />
            {copied ? (
              <T fixed en="Link copied" hi="लिंक कॉपी हुआ" />
            ) : (
              <T fixed en="Copy the link to this page" hi="इस पेज का लिंक कॉपी करें" />
            )}
          </button>
        )}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onAgain}
            className="type-label rounded-control text-brand hover:text-brand-hover"
          >
            <T fixed en="Give another" hi="एक और दीजिए" />
          </button>
          <Link
            href="/blankets"
            className="group type-label inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover"
          >
            <T fixed en="See the board" hi="बोर्ड देखें" />
            <Arrow />
          </Link>
        </div>
        <p className="type-caption text-text-3">
          <T
            en="This page holds no name and no phone number. Anyone with the link sees only this bundle."
            hi="इस पेज पर न नाम है, न फ़ोन नंबर। लिंक वाला कोई भी सिर्फ़ यही बंडल देखता है।"
          />
        </p>
      </div>
    </div>
  );
}
