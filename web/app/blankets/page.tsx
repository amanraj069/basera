"use client";

import useSWR from "swr";
import { getJson } from "@/lib/api";
import type { Board } from "@/lib/blankets";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { PrimaryLink, SecondaryLink } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { ErrorState, Skeleton } from "@/components/States";
import { CONTAINER } from "@/components/Page";
import { Icon } from "@/components/icons/Icon";
import { NeedBar, PANEL, StockBanner } from "@/components/blankets/Parts";

// The public board: what shelters asked for tonight, and where the spare
// blankets and jackets are right now.
export default function BlanketsPage() {
  const { data, error } = useSWR<Board>("/blankets", getJson, { refreshInterval: 5000 });
  const failed = Boolean(error) && !data;
  const simulated = data?.points.some((p) => p.tag === "SIMULATED");

  return (
    <>
      {simulated && <StockBanner />}
      <SiteHeader />
      <main>
        {/* Two columns from just under the header. Left: what to do and what
            shelters need. Right: the honours board and where to leave a gift. */}
        <div
          className={`${CONTAINER} grid grid-cols-[minmax(0,1fr)_380px] items-start gap-x-8 gap-y-6 pt-8 pb-20 max-lg:grid-cols-1 max-sm:gap-y-4 max-sm:pt-5 max-sm:pb-6`}
        >
          <div className="flex min-w-0 flex-col gap-6 max-sm:gap-4">
            <header>
              <h1 className="type-h2 font-[300] tracking-[-0.03em]">
                <T en="Blanket Run" hi="कंबल सेवा" />
              </h1>
              <p className="type-lead mt-3 max-w-[36em] text-text-2 max-sm:mt-2">
                <T
                  en="Spare blankets and jackets, carried by volunteers to the shelters that asked for them tonight."
                  hi="फ़ालतू कंबल और जैकेट, जिन्हें स्वयंसेवक उन रैन बसेरों तक पहुँचाते हैं जिन्होंने आज रात माँगे हैं।"
                />
              </p>
              <Actions className="mt-5 max-sm:mt-4" />
            </header>
            {failed ? (
              <ErrorState>
                <T
                  en="The board did not load. Basera tries again every 5 seconds."
                  hi="बोर्ड लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
                />
              </ErrorState>
            ) : !data ? (
              <Skeleton className="h-[320px] rounded-panel" />
            ) : (
              <>
                <Needs data={data} />
                <Points data={data} />
              </>
            )}
          </div>
          <aside className="flex min-w-0 flex-col gap-6 max-sm:gap-4">
            {failed ? null : !data ? (
              <>
                <Skeleton className="h-[220px] rounded-panel" />
                <Skeleton className="h-[240px] rounded-panel" />
              </>
            ) : (
              <>
                <HonoursBoard data={data} />
                <Totals data={data} />
              </>
            )}
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// The numbers of the night as a short list. Each one is the sum of the bundles.
function Totals({ data }: { data: Board }) {
  const sum = { en: "The sum of the bundles in that state", hi: "उस हालत के बंडलों का जोड़" };
  const cells = [
    {
      n: data.totals.waiting,
      id: "waiting",
      en: "Waiting at collection points",
      hi: "संग्रह केंद्रों पर इंतज़ार में",
    },
    {
      n: data.totals.onTheWay,
      id: "on-the-way",
      en: "On the way with volunteers",
      hi: "स्वयंसेवकों के साथ रास्ते में",
    },
    {
      n: data.totals.delivered,
      id: "delivered-tonight",
      en: "Delivered to shelters tonight",
      hi: "आज रात रैन बसेरों तक पहुँचे",
    },
  ];
  return (
    <section
      aria-labelledby="totals-label"
      data-testid="blanket-totals"
      className={`${PANEL} overflow-hidden`}
    >
      <div className="flex min-h-11 items-center border-b border-line px-5 py-2 max-sm:px-4">
        <h2 id="totals-label" className="type-label text-text-2">
          <T en="Tonight in numbers" hi="आज रात के आँकड़े" />
        </h2>
      </div>
      <dl className="divide-y divide-line">
        {cells.map((c) => (
          <div key={c.id} className="flex items-baseline gap-4 px-5 py-3 max-sm:px-4">
            <dt className="type-body-sm min-w-0 flex-1 text-text-2">
              <T en={c.en} hi={c.hi} />
              <DataTag tag="LIVE" source={sum} />
            </dt>
            <dd className="num-lg" data-testid={`total-${c.id}`}>
              {c.n}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline gap-4 px-5 py-3 max-sm:px-4">
          <dt className="type-body-sm min-w-0 flex-1 text-text-2">
            <T en="Handed out on the street by van crews" hi="वैन क्रू ने सड़क पर बाँटे" />
            <DataTag tag={data.handedOut.tag} source="Counted from tonight's reports" />
          </dt>
          <dd className="num-lg">{data.handedOut.blankets}</dd>
        </div>
      </dl>
    </section>
  );
}

function Needs({ data }: { data: Board }) {
  return (
    <section aria-labelledby="needs-label" className={`${PANEL} overflow-hidden`}>
      <div className="flex min-h-11 items-center gap-3 border-b border-line px-6 py-2 max-sm:px-4">
        <h2 id="needs-label" className="type-label text-text-2">
          <T en="What shelters asked for tonight" hi="आज रात रैन बसेरों ने क्या माँगा" />
        </h2>
        <span className="type-caption ml-auto text-text-3 max-sm:hidden">
          <T
            en="A shelter never receives more than its caretaker asked for"
            hi="किसी रैन बसेरे को उसकी माँग से ज़्यादा कभी नहीं भेजा जाता"
          />
        </span>
      </div>
      {data.needs.length === 0 ? (
        <div className="flex items-center gap-6 px-6 py-6 max-sm:flex-col max-sm:items-start max-sm:gap-3 max-sm:px-4 max-sm:py-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-tint text-brand max-sm:hidden">
            <Icon name="caretaker" size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="type-heading">
              <T en="No shelter has asked yet tonight" hi="आज रात अभी किसी रैन बसेरे ने नहीं माँगा" />
            </p>
            <p className="type-body-sm mt-1 max-w-[44em] text-text-2">
              <T
                en="A caretaker sets how many blankets and jackets the shelter needs, and the ask shows here within 5 seconds. Until then the bundles wait at their collection points."
                hi="देखभालकर्ता बताते हैं कि रैन बसेरे को कितने कंबल और जैकेट चाहिए, और माँग 5 सेकंड में यहाँ दिखती है। तब तक बंडल अपने संग्रह केंद्रों पर इंतज़ार करते हैं।"
              />
            </p>
          </div>
          <SecondaryLink href="/shelter">
            <T fixed en="Open the shelter screen" hi="रैन बसेरे की स्क्रीन खोलें" />
            <Arrow />
          </SecondaryLink>
        </div>
      ) : (
        <ul
          className="grid grid-cols-2 max-xl:grid-cols-1 [&>li]:border-t-0 [&>li]:border-b [&>li]:border-line xl:[&>li:nth-child(odd)]:border-r"
          data-testid="needs"
        >
          {data.needs.map((n) => (
            <NeedBar key={`${n.code}-${n.item}`} need={n} />
          ))}
        </ul>
      )}
    </section>
  );
}

// Where to leave a gift. The public sees the place, never how much waits
// there. Only a signed in volunteer sees the stock.
function Points({ data }: { data: Board }) {
  return (
    <section aria-labelledby="points-label" className={`${PANEL} overflow-hidden`}>
      <div className="flex min-h-11 items-center border-b border-line px-5 py-2 max-sm:px-4">
        <h2 id="points-label" className="type-label text-text-2">
          <T en="Collection points" hi="संग्रह केंद्र" />
        </h2>
      </div>
      {data.points.length === 0 ? (
        <p className="type-body-sm p-5 text-text-2 max-sm:p-4">
          <T
            en="No collection point is open yet. They show here once the stock is loaded."
            hi="अभी कोई संग्रह केंद्र खुला नहीं है। स्टॉक डलते ही वे यहाँ दिखेंगे।"
          />
        </p>
      ) : (
        <ul className="grid grid-cols-3 divide-x divide-line max-md:grid-cols-1 max-md:divide-x-0 max-md:divide-y">
          {data.points.map((p) => (
            <li
              key={p.id}
              className="flex items-start gap-3 px-5 py-3.5 max-sm:px-4"
              data-testid="point"
            >
              <Icon name="pin-rounded" size={20} className="mt-0.5 shrink-0 text-brand" />
              <div className="min-w-0">
                <h3 className="type-body font-[500]">
                  <T en={p.name} hi={p.nameHi} />
                  <DataTag
                    tag={p.tag}
                    source={{
                      en: "A simulated collection point at a public place",
                      hi: "एक सार्वजनिक जगह पर सिम्युलेटेड संग्रह केंद्र",
                    }}
                  />
                </h3>
                <p className="type-caption mt-0.5 text-text-2">{p.landmark}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Give and carry, the two things a visitor can do.
function Actions({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-wrap gap-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-2 max-sm:[&>a]:h-11 max-sm:[&>a]:px-2 ${className}`}
    >
      <PrimaryLink href="/blankets/give" size="lg">
        <T fixed en="Give a blanket" hi="कंबल दीजिए" />
        <Arrow />
      </PrimaryLink>
      <SecondaryLink href="/volunteer" size="lg">
        <T fixed en="Carry a bundle" hi="बंडल पहुँचाइए" />
      </SecondaryLink>
    </div>
  );
}

// The leaderboard: who carried the most, counted from delivered bundles.
// What a top carrier gets is up to whoever runs the drive, not the platform.
function HonoursBoard({ data }: { data: Board }) {
  const h = data.honours;
  if (!h) return null;
  const counted = {
    en: "Counted from delivered bundles. Carriers are simulated accounts",
    hi: "पहुँचे हुए बंडलों से गिना गया। पहुँचाने वाले सिम्युलेटेड खाते हैं",
  };
  return (
    <section
      aria-labelledby="honours-label"
      className={`${PANEL} overflow-hidden`}
      data-testid="honours"
    >
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-5 py-2 max-sm:px-4">
        <h2 id="honours-label" className="type-label text-text-2">
          <T en="Leaderboard" hi="लीडरबोर्ड" />
        </h2>
        <span className="type-caption text-text-3">
          <T en="Items delivered" hi="पहुँचाई गई चीज़ें" />
        </span>
      </div>
      {h.carriers.length === 0 ? (
        <p className="type-body-sm px-5 py-5 text-text-2 max-sm:px-4">
          <T en="No bundle has been delivered yet." hi="अभी कोई बंडल नहीं पहुँचा।" />
        </p>
      ) : (
        <ol className="divide-y divide-line">
          {h.carriers.slice(0, 5).map((c, i) => (
            <li key={c.number} className="flex items-center gap-3.5 px-5 py-3 max-sm:px-4">
              <span
                className={`type-label grid size-8 shrink-0 place-items-center rounded-full tabular-nums ${
                  i === 0 ? "bg-primary text-on-primary" : "bg-surface-sunken text-text-2"
                }`}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="type-body truncate font-[500]">
                  <T
                    en={c.name?.en ?? `Volunteer ${c.number}`}
                    hi={c.name?.hi ?? `स्वयंसेवक ${c.number}`}
                  />
                </p>
                <p className="type-caption text-text-2">
                  <T
                    en={`${c.bundles} ${c.bundles === 1 ? "bundle" : "bundles"} carried`}
                    hi={`${c.bundles} बंडल पहुँचाए`}
                  />
                </p>
              </div>
              <span className="num-lg">
                {c.items}
                <DataTag tag={h.tag} source={counted} />
              </span>
            </li>
          ))}
        </ol>
      )}
      {h.gifts.length > 0 && (
        <div className="border-t border-line px-5 py-4 max-sm:px-4">
          <h3 className="type-caption text-text-2">
            <T en="Most gifts left at" hi="सबसे ज़्यादा दान यहाँ आया" />
          </h3>
          <ol className="mt-2 flex flex-col">
            {h.gifts.slice(0, 3).map((g) => (
              <li key={g.point} className="flex items-baseline gap-3 py-1">
                <span className="type-body-sm min-w-0 flex-1 truncate">
                  <T en={g.point} hi={g.pointHi ?? g.point} />
                </span>
                <span className="type-body-sm text-text-2 tabular-nums">
                  {g.items} <T en="items" hi="चीज़ें" />
                  <DataTag
                    tag="LIVE"
                    source={{
                      en: "Counted from bundles donors left",
                      hi: "दाताओं के छोड़े बंडलों से गिना गया",
                    }}
                  />
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
