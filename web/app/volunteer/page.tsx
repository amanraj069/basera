"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import { ApiError } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import type { Mine, RunView } from "@/lib/blankets";
import type { Words } from "@/lib/lang";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { T, W } from "@/components/T";
import { Button, Spinner } from "@/components/Buttons";
import { ErrorState, Skeleton, StaleNote } from "@/components/States";
import { SHELL } from "@/components/Page";
import { BigCountdown, FieldToast } from "@/components/field/Screen";
import { WarmGift } from "@/components/home/WarmGift";
import {
  Amount,
  BundleRow,
  Count,
  ItemGlyph,
  PANEL,
  StockBanner,
  Trail,
} from "@/components/blankets/Parts";

export default function VolunteerPage() {
  return <RoleGate role="volunteer">{() => <Volunteer />}</RoleGate>;
}

const WHY: Record<string, Words> = {
  claimed: {
    en: "Someone just claimed this one. Pick another.",
    hi: "किसी ने अभी इसे ले लिया। कोई और चुनें।",
  },
  busy: {
    en: "You already hold a bundle. Finish that one first.",
    hi: "आपके पास पहले से एक बंडल है। पहले उसे पूरा करें।",
  },
  no_need: {
    en: "No shelter has room for this bundle right now. Try a smaller one.",
    hi: "अभी किसी रैन बसेरे में इस बंडल की जगह नहीं है। कोई छोटा बंडल आज़माएँ।",
  },
  not_yours: {
    en: "This bundle is no longer yours. The hold may have run out.",
    hi: "यह बंडल अब आपका नहीं है। शायद समय खत्म हो गया।",
  },
  other: {
    en: "That did not save. Check your connection and try again.",
    hi: "यह सेव नहीं हुआ। अपना कनेक्शन जाँचें और फिर कोशिश करें।",
  },
};

const HOW: Words[] = [
  {
    en: "Claim one bundle. It is held for you for 30 minutes.",
    hi: "एक बंडल लें। यह 30 मिनट आपके लिए रखा जाता है।",
  },
  {
    en: "Count it at the collection point before you leave.",
    hi: "निकलने से पहले संग्रह केंद्र पर गिन लें।",
  },
  {
    en: "Drop it at the shelter shown and mark it delivered.",
    hi: "दिखाए गए रैन बसेरे पर दें और पहुँचा हुआ दर्ज करें।",
  },
];

const STEPS: Words[] = [
  { en: "Claimed", hi: "लिया" },
  { en: "Picked up", hi: "उठाया" },
  { en: "Dropped", hi: "पहुँचाया" },
];

function Volunteer() {
  const { data, error, mutate } = useSWR<RunView>("/blankets/run", getAuthed, {
    refreshInterval: 5000,
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<Words | null>(null);
  const [good, setGood] = useState(true);
  const clear = useCallback(() => setToast(null), []);

  async function act(key: string, path: string, body: unknown, done?: Words) {
    setBusy(key);
    try {
      await mutate(postAuthed<RunView>(path, body), { revalidate: false });
      if (done) {
        setGood(true);
        setToast(done);
      }
    } catch (e) {
      setGood(false);
      setToast(WHY[e instanceof ApiError ? e.code : ""] ?? WHY.other!);
      void mutate();
    } finally {
      setBusy(null);
    }
  }

  const open =
    data?.points.filter((p) => (p.bundles ?? []).some((b) => b.status === "AVAILABLE")) ?? [];
  const body = (() => {
    if (error && !data)
      return (
        <div className="col-span-full">
          <ErrorState>
            <T
              en="The bundles did not load. Basera tries again every 5 seconds."
              hi="बंडल लोड नहीं हुए। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
            />
          </ErrorState>
        </div>
      );
    if (!data)
      return (
        <>
          <Skeleton className="h-[420px] w-full rounded-panel max-lg:h-[140px] lg:h-[calc(100svh-104px)]" />
          <div data-testid="loading">
            <Skeleton className="h-[420px] w-full rounded-panel lg:h-[calc(100svh-104px)]" />
          </div>
        </>
      );
    return (
      <>
        <aside
          className={`${PANEL} flex flex-col overflow-hidden lg:sticky lg:top-20 lg:min-h-[calc(100svh-104px)]`}
        >
          {/* The drawing takes the room that is left, so the card fills the screen. */}
          <div className="grid flex-1 place-items-center bg-brand-tint px-6 py-4 max-lg:hidden">
            <WarmGift className="h-auto w-full max-w-[300px]" />
          </div>
          <div className="p-5 max-sm:p-4">
            <p className="type-label text-text-3">
              <T en="Volunteer" hi="स्वयंसेवक" />
            </p>
            <h1 className="type-title mt-1 text-balance">
              {data.mine ? (
                <T en="Your bundle" hi="आपका बंडल" />
              ) : (
                <T en="Pick a bundle to carry" hi="पहुँचाने के लिए एक बंडल चुनें" />
              )}
            </h1>
          </div>
          <dl className="flex divide-x divide-line border-t border-line">
            {(
              [
                [data.totals.waiting, "Waiting", "इंतज़ार में"],
                [data.totals.onTheWay, "On the way", "रास्ते में"],
                [data.totals.delivered, "Delivered", "पहुँचे"],
              ] as const
            ).map(([n, en, hi]) => (
              <div
                key={en}
                className="flex min-w-0 flex-1 flex-col-reverse gap-0.5 px-5 py-3 max-sm:px-4"
              >
                <dt className="type-caption text-text-2">
                  <T en={en} hi={hi} />
                </dt>
                <dd className="type-heading tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
          <ol className="flex flex-col gap-3 border-t border-line p-5 max-lg:hidden">
            {HOW.map((h, i) => (
              <li key={h.en} className="flex gap-3">
                <span className="type-caption w-5 shrink-0 pt-px font-[600] text-brand tabular-nums">
                  0{i + 1}
                </span>
                <span className="type-body-sm text-text-2">
                  <W w={h} />
                </span>
              </li>
            ))}
          </ol>
        </aside>
        <div className="flex min-w-0 flex-col gap-5 lg:min-h-[calc(100svh-104px)]">
          {data.mine ? (
            <RunCard
              key={`${data.mine.bundle}-${data.mine.status}`}
              mine={data.mine}
              busy={busy}
              act={act}
            />
          ) : open.length === 0 ? (
            <div
              className={`${PANEL} flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center`}
            >
              <WarmGift className="h-auto w-[240px] lg:w-[320px]" />
              <h2 className="type-title">
                <T en="Nothing is waiting right now" hi="अभी कुछ इंतज़ार में नहीं है" />
              </h2>
              <p className="type-body-sm max-w-[34em] text-text-2">
                <T
                  en="When someone leaves a blanket or a jacket at a collection point, it shows here within 5 seconds."
                  hi="जब कोई किसी संग्रह केंद्र पर कंबल या जैकेट छोड़ेगा, वह 5 सेकंड में यहाँ दिखेगा।"
                />
              </p>
            </div>
          ) : (
            open.map((p) => (
              <section key={p.id} className={`${PANEL} overflow-hidden`} data-testid="point">
                <div className="px-5 py-4 max-sm:px-4">
                  <h2 className="type-heading">
                    <T en={p.name} hi={p.nameHi} />
                  </h2>
                  <p className="type-caption mt-0.5 text-text-2">{p.landmark}</p>
                </div>
                <ul>
                  {(p.bundles ?? [])
                    .filter((b) => b.status === "AVAILABLE")
                    .map((b) => (
                      <BundleRow
                        key={b.id}
                        bundle={b}
                        action={
                          <Button
                            size="md"
                            variant="secondary"
                            disabled={busy !== null}
                            onClick={() =>
                              void act(b.id, "/blankets/claim", { point: p.id, bundle: b.id })
                            }
                          >
                            {busy === b.id && <Spinner />}
                            <T fixed en="Claim" hi="लें" />
                          </Button>
                        }
                      />
                    ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </>
    );
  })();

  return (
    <>
      {data?.points.some((p) => p.tag === "SIMULATED") && <StockBanner />}
      <TopBar night={data?.night} role={<T fixed en="Volunteer" hi="स्वयंसेवक" />} />
      <main className={`${SHELL} pt-6 pb-24 lg:pb-6`}>
        <div className="mx-auto grid w-full max-w-[1152px] grid-cols-[360px_minmax(0,1fr)] items-start gap-6 max-lg:grid-cols-1 max-lg:gap-5">
          {body}
        </div>
      </main>
      <StaleNote show={Boolean(error && data)} />
      <FieldToast
        message={toast ? <W w={toast} /> : null}
        state={good ? "sheltered" : "waiting"}
        onDone={clear}
      />
    </>
  );
}

// The one bundle this volunteer holds, with the next thing to do.
function RunCard({
  mine,
  busy,
  act,
}: {
  mine: Mine;
  busy: string | null;
  act: (key: string, path: string, body: unknown, done?: Words) => Promise<void>;
}) {
  const [found, setFound] = useState(mine.size);
  const working = busy !== null;
  const at = mine.status === "CLAIMED" ? 1 : 2;

  return (
    <section
      className={`${PANEL} row-in flex flex-col`}
      data-testid="run"
      data-status={mine.status}
    >
      <div className="border-b border-line px-3 py-5">
        <Trail at={at} steps={STEPS} />
      </div>

      {mine.status === "CLAIMED" && (
        <>
          <div className="flex items-start justify-between gap-4 p-5 max-sm:p-4">
            <div className="flex min-w-0 items-start gap-3">
              <ItemGlyph item={mine.item} size={32} />
              <div className="min-w-0">
                <p className="type-label text-text-3">
                  <T en="Pick up" hi="उठाइए" />
                </p>
                <p className="type-title mt-1 text-balance">
                  <T
                    en={
                      <>
                        <Amount item={mine.item} n={mine.size} /> at {mine.point.name}
                      </>
                    }
                    hi={
                      <>
                        {mine.point.name} से <Amount item={mine.item} n={mine.size} />
                      </>
                    }
                  />
                </p>
                <p className="type-body-sm mt-1 text-text-2">{mine.point.landmark}</p>
              </div>
            </div>
            {mine.holdUntil && (
              <div className="shrink-0 rounded-control bg-surface-sunken px-3 py-2 shadow-[0_0_0_1px_var(--line)]">
                <BigCountdown
                  deadline={mine.holdUntil}
                  label={{ en: "Held for you", hi: "आपके लिए रखा" }}
                />
              </div>
            )}
          </div>
          <Drop mine={mine} />
          <div className="flex items-center justify-between gap-4 border-t border-line p-5 max-sm:p-4">
            <div>
              <p className="type-label">
                <T en="How many are there?" hi="वहाँ कितने हैं?" />
              </p>
              <p className="type-caption mt-0.5 text-text-2">
                <T en="Count them before you leave" hi="निकलने से पहले गिन लें" />
              </p>
            </div>
            <Count
              value={found}
              min={1}
              max={mine.size}
              onChange={setFound}
              disabled={working}
              label={{ en: "How many are there", hi: "वहाँ कितने हैं" }}
              testid="found"
            />
          </div>
          <div className="flex flex-col gap-3 border-t border-line p-5 max-sm:p-4">
            <Button
              size="lg"
              className="w-full"
              disabled={working}
              onClick={() =>
                void act(
                  "pickup",
                  "/blankets/pickup",
                  { found },
                  found < mine.size
                    ? {
                        en: `Thanks. The board now says ${found}.`,
                        hi: `धन्यवाद। बोर्ड पर अब ${found} है।`,
                      }
                    : undefined,
                )
              }
            >
              {busy === "pickup" && <Spinner />}
              <T fixed en={`I picked up ${found}`} hi={`मैंने ${found} उठा लिए`} />
            </Button>
            <button
              type="button"
              disabled={working}
              onClick={() =>
                void act(
                  "none",
                  "/blankets/pickup",
                  { found: 0 },
                  {
                    en: "Thanks for checking. It is off the board now.",
                    hi: "देखने के लिए धन्यवाद। यह अब बोर्ड से हट गया है।",
                  },
                )
              }
              className="type-label self-center rounded-control text-text-2 hover:text-text disabled:opacity-40"
            >
              <T fixed en="None here" hi="यहाँ कुछ नहीं है" />
            </button>
          </div>
        </>
      )}

      {mine.status === "PICKED_UP" && (
        <>
          <div className="flex items-start gap-3 p-5 max-sm:p-4">
            <ItemGlyph item={mine.item} size={32} />
            <div className="min-w-0">
              <p className="type-label text-text-3">
                <T en="Take it to" hi="यहाँ ले जाइए" />
              </p>
              <p className="type-title mt-1 text-balance" data-testid="drop-name">
                {mine.dropName}
              </p>
              <p className="type-body-sm mt-1 text-text-2">
                <Amount item={mine.item} n={mine.size} />
                {mine.dropMinutes !== null && (
                  <T
                    en={
                      <>
                        , about <span className="tabular-nums">{mine.dropMinutes}</span> min by car
                      </>
                    }
                    hi={
                      <>
                        , कार से लगभग <span className="tabular-nums">{mine.dropMinutes}</span> मिनट
                      </>
                    }
                  />
                )}
              </p>
            </div>
          </div>
          {mine.dropChanged && <Changed />}
          <div className="border-t border-line p-5 max-sm:p-4">
            <Button
              size="lg"
              className="w-full"
              disabled={working}
              onClick={() =>
                void act(
                  "deliver",
                  "/blankets/deliver",
                  {},
                  {
                    en: `Delivered to ${mine.dropName}. Thank you.`,
                    hi: `${mine.dropName} पहुँचा दिया। धन्यवाद।`,
                  },
                )
              }
            >
              {busy === "deliver" && <Spinner />}
              <T fixed en="I dropped it at the shelter" hi="मैंने इसे रैन बसेरे पर दे दिया" />
            </Button>
          </div>
        </>
      )}

      {mine.status === "RETURNING" && (
        <>
          <div className="flex items-start gap-3 p-5 max-sm:p-4">
            <ItemGlyph item={mine.item} size={32} />
            <div className="min-w-0">
              <p className="type-label text-text-3">
                <T en="Take it back to" hi="वापस यहाँ ले जाइए" />
              </p>
              <p className="type-title mt-1 text-balance">{mine.point.name}</p>
              <p className="type-body-sm mt-1 text-text-2">
                <T
                  en="The shelter lowered its ask and no other shelter needs this bundle right now."
                  hi="रैन बसेरे ने अपनी माँग घटा दी और अभी किसी और को यह बंडल नहीं चाहिए।"
                />
              </p>
            </div>
          </div>
          <div className="border-t border-line p-5 max-sm:p-4">
            <Button
              size="lg"
              className="w-full"
              disabled={working}
              onClick={() =>
                void act(
                  "return",
                  "/blankets/return",
                  {},
                  {
                    en: "Back on the board. Thank you.",
                    hi: "फिर से बोर्ड पर है। धन्यवाद।",
                  },
                )
              }
            >
              {busy === "return" && <Spinner />}
              <T fixed en="I put it back" hi="मैंने इसे वापस रख दिया" />
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

// Where the bundle will go, shown before pickup.
function Drop({ mine }: { mine: Mine }) {
  return (
    <>
      <p className="type-body-sm border-t border-line px-5 py-3 text-text-2 max-sm:px-4">
        <T
          en={
            <>
              Then take it to <span className="font-[500] text-text">{mine.dropName}</span>
              {mine.dropMinutes !== null ? `, about ${mine.dropMinutes} min by car` : ""}.
            </>
          }
          hi={
            <>
              फिर इसे <span className="font-[500] text-text">{mine.dropName}</span> ले जाइए
              {mine.dropMinutes !== null ? `, कार से लगभग ${mine.dropMinutes} मिनट` : ""}।
            </>
          }
        />
      </p>
      {mine.dropChanged && <Changed />}
    </>
  );
}

function Changed() {
  return (
    <p role="status" className="type-body-sm bg-waiting-tint px-5 py-3 text-text max-sm:px-4">
      <T
        en="The shelter changed. The first one lowered its ask, so this is the next nearest with room."
        hi="रैन बसेरा बदल गया। पहले वाले ने माँग घटा दी, इसलिए यह अगला सबसे पास वाला है जहाँ जगह है।"
      />
    </p>
  );
}
