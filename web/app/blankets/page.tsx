"use client";

import type { ReactNode } from "react";
import useSWR from "swr";
import { getJson } from "@/lib/api";
import type { Tag } from "@/lib/api";
import type { Board } from "@/lib/blankets";
import type { Words } from "@/lib/lang";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { PrimaryLink, SecondaryLink } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { ErrorState, Skeleton } from "@/components/States";
import { CONTAINER } from "@/components/Page";
import { CompactHead } from "@/components/public/Head";
import { WarmGift } from "@/components/home/WarmGift";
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
        <CompactHead
          title={<T en="Blanket Run" hi="कंबल सेवा" />}
          lead={
            <T
              en="Spare blankets and jackets, carried by volunteers to the shelters that asked for them tonight."
              hi="फ़ालतू कंबल और जैकेट, जिन्हें स्वयंसेवक उन रैन बसेरों तक पहुँचाते हैं जिन्होंने आज रात माँगे हैं।"
            />
          }
          below={<Actions className="lg:hidden" />}
        />
        <div
          className={`${CONTAINER} mt-8 flex flex-col gap-6 pb-20 max-sm:mt-5 max-sm:gap-4 max-sm:pb-6`}
        >
          {failed ? (
            <ErrorState>
              <T
                en="The board did not load. Basera tries again every 5 seconds."
                hi="बोर्ड लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
              />
            </ErrorState>
          ) : !data ? (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6 max-lg:grid-cols-1">
                <div className="flex flex-col gap-6">
                  <Skeleton className="h-[104px] rounded-panel" />
                  <Skeleton className="h-[160px] rounded-panel" />
                  <Skeleton className="h-[220px] rounded-panel" />
                </div>
                <Skeleton className="h-[520px] rounded-panel max-lg:h-[240px]" />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6 max-lg:grid-cols-1 max-sm:gap-4">
              <div className="flex min-w-0 flex-col gap-6 max-sm:gap-4">
                <Totals data={data} />
                <Needs data={data} />
                <HonoursBoard data={data} />
              </div>
              <aside className="flex min-w-0 flex-col gap-6 max-sm:gap-4 lg:sticky lg:top-24">
                <section className={`${PANEL} overflow-hidden max-lg:hidden`}>
                  <div className="border-b border-line bg-surface-sunken px-6 pt-5">
                    <WarmGift className="mx-auto h-auto w-[240px]" />
                  </div>
                  <div className="p-5">
                    <h2 className="type-heading">
                      <T en="Have a spare blanket or jacket?" hi="फ़ालतू कंबल या जैकेट है?" />
                    </h2>
                    <p className="type-body-sm mt-1 text-text-2">
                      <T
                        en="Leave it at a collection point, or carry a bundle to a shelter that asked. No app and no sign up."
                        hi="इसे किसी संग्रह केंद्र पर छोड़िए, या बंडल उस रैन बसेरे तक पहुँचाइए जिसने माँगा है। न ऐप, न साइन अप।"
                      />
                    </p>
                    <Actions className="mt-4" stacked />
                  </div>
                </section>
                <Points data={data} />
              </aside>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// The numbers of the night in one strip. Each one is the sum of the bundles.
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
      aria-label="Tonight in numbers"
      data-testid="blanket-totals"
      className={`${PANEL} grid grid-cols-4 divide-x divide-line max-xl:grid-cols-2 max-xl:divide-x-0 max-xl:[&>*:nth-child(odd)]:border-r max-xl:[&>*:nth-child(odd)]:border-line max-xl:[&>*:nth-child(-n+2)]:border-b max-xl:[&>*:nth-child(-n+2)]:border-line`}
    >
      {cells.map((c) => (
        <div
          key={c.id}
          className="flex min-w-0 flex-col gap-1 px-5 py-5 max-sm:gap-0.5 max-sm:px-4 max-sm:py-3"
        >
          <span className="num-lg" data-testid={`total-${c.id}`}>
            {c.n}
          </span>
          <span className="type-caption text-text-2">
            <T en={c.en} hi={c.hi} />
            <DataTag tag="LIVE" source={sum} />
          </span>
        </div>
      ))}
      <div className="flex min-w-0 flex-col gap-1 px-5 py-5 max-sm:gap-0.5 max-sm:px-4 max-sm:py-3">
        <span className="num-lg">{data.handedOut.blankets}</span>
        <span className="type-caption text-text-2">
          <T en="Handed out on the street by van crews" hi="वैन क्रू ने सड़क पर बाँटे" />
          <DataTag tag={data.handedOut.tag} source="Counted from tonight's reports" />
        </span>
      </div>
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
        <ul className="divide-y divide-line">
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
function Actions({ className = "", stacked = false }: { className?: string; stacked?: boolean }) {
  return (
    <div
      className={`${stacked ? "grid gap-2 [&>a]:w-full [&>a]:justify-center" : "flex flex-wrap gap-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-2 max-sm:[&>a]:h-11 max-sm:[&>a]:px-2"} ${className}`}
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

// The honours board. Carriers are ready made accounts with made up names, and
// gifts are counted by collection point, because Basera keeps no real names.
function HonoursBoard({ data }: { data: Board }) {
  const h = data.honours;
  if (!h) return null;
  const empty = h.carriers.length === 0 && h.gifts.length === 0;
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
      <div className="flex min-h-11 items-center gap-3 border-b border-line px-6 py-2 max-sm:px-4">
        <h2 id="honours-label" className="type-label text-text-2">
          <T en="Honours board" hi="सम्मान सूची" />
        </h2>
        <span className="type-caption ml-auto text-text-3 max-sm:hidden">
          <T en="Demo accounts with made up names" hi="डेमो खाते, नाम बनाए हुए हैं" />
        </span>
      </div>
      {empty ? (
        <div className="px-6 py-6 max-sm:px-4 max-sm:py-4">
          <p className="type-heading">
            <T en="Nobody is on the board yet" hi="सूची में अभी कोई नहीं है" />
          </p>
          <p className="type-body-sm mt-1 max-w-[44em] text-text-2">
            <T
              en="The first volunteer to drop a bundle at a shelter leads it. Every blanket they carry is one person warmer tonight."
              hi="जो स्वयंसेवक सबसे पहले बंडल रैन बसेरे पहुँचाएगा, वही सबसे ऊपर होगा। उनका हर कंबल आज रात एक व्यक्ति को गर्म रखता है।"
            />
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 divide-x divide-line max-md:grid-cols-1 max-md:divide-x-0 max-md:divide-y">
          <Ranks
            title={<T en="Carried the most" hi="सबसे ज़्यादा पहुँचाया" />}
            none={<T en="No bundle delivered yet." hi="अभी कोई बंडल नहीं पहुँचा।" />}
            rows={h.carriers.map((c) => ({
              key: String(c.number),
              name: (
                <T
                  en={c.name?.en ?? `Volunteer ${c.number}`}
                  hi={c.name?.hi ?? `स्वयंसेवक ${c.number}`}
                />
              ),
              items: c.items,
              bundles: c.bundles,
            }))}
            tag={h.tag}
            source={counted}
          />
          <Ranks
            title={<T en="Where people gave the most" hi="जहाँ लोगों ने सबसे ज़्यादा दिया" />}
            none={<T en="No gift left yet. Yours could be the first." hi="अभी कोई दान नहीं आया।" />}
            rows={h.gifts.map((g) => ({
              key: g.point,
              name: <T en={g.point} hi={g.pointHi ?? g.point} />,
              items: g.items,
              bundles: g.bundles,
            }))}
            tag="LIVE"
            source={{ en: "Counted from bundles donors left", hi: "दाताओं के छोड़े बंडलों से गिना गया" }}
          />
        </div>
      )}
    </section>
  );
}

function Ranks({
  title,
  none,
  rows,
  tag,
  source,
}: {
  title: ReactNode;
  none: ReactNode;
  rows: { key: string; name: ReactNode; items: number; bundles: number }[];
  tag: Tag;
  source: Words;
}) {
  return (
    <div className="min-w-0 px-6 py-4 max-sm:px-4">
      <h3 className="type-caption text-text-2">{title}</h3>
      {rows.length === 0 ? (
        <p className="type-body-sm mt-2 text-text-3">{none}</p>
      ) : (
        <ol className="mt-2 flex flex-col">
          {rows.slice(0, 5).map((r, i) => (
            <li key={r.key} className="flex items-baseline gap-3 py-1.5">
              <span className="type-mono w-5 shrink-0 text-text-3">{i + 1}</span>
              <span className={`type-body min-w-0 flex-1 truncate ${i === 0 ? "font-[500]" : ""}`}>
                {r.name}
              </span>
              <span className="type-body-sm whitespace-nowrap text-text-2">
                <span className="text-text tabular-nums">{r.items}</span> <T en="items" hi="चीज़ें" />
                <span className="text-text-3">
                  {" "}
                  <T
                    en={`in ${r.bundles} ${r.bundles === 1 ? "bundle" : "bundles"}`}
                    hi={`${r.bundles} बंडल में`}
                  />
                </span>
                <DataTag tag={tag} source={source} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
