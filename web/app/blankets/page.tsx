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
import { CompactHead } from "@/components/public/Head";
import { WarmGift } from "@/components/home/WarmGift";
import { Icon } from "@/components/icons/Icon";
import { BundleRow, NeedBar, PANEL, StockBanner } from "@/components/blankets/Parts";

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
          below={
            <div className="flex flex-wrap gap-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-2 max-sm:[&>a]:h-11 max-sm:[&>a]:px-2">
              <PrimaryLink href="/blankets/give" size="lg">
                <T fixed en="Give a blanket" hi="कंबल दीजिए" />
                <Arrow />
              </PrimaryLink>
              <SecondaryLink href="/volunteer" size="lg">
                <T fixed en="Carry a bundle" hi="बंडल पहुँचाइए" />
              </SecondaryLink>
            </div>
          }
          aside={<WarmGift className="h-auto w-[300px] shrink-0 max-lg:hidden" />}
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
              <Skeleton className="h-[104px] rounded-panel" />
              <Skeleton className="h-[160px] rounded-panel" />
              <div className="grid grid-cols-3 gap-6 max-lg:grid-cols-1">
                <Skeleton className="h-[240px] rounded-panel" />
                <Skeleton className="h-[240px] rounded-panel" />
                <Skeleton className="h-[240px] rounded-panel" />
              </div>
            </>
          ) : (
            <>
              <Totals data={data} />
              <Needs data={data} />
              <Points data={data} />
            </>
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
      className={`${PANEL} grid grid-cols-4 divide-x divide-line max-md:grid-cols-2 max-md:divide-x-0 max-md:[&>*:nth-child(odd)]:border-r max-md:[&>*:nth-child(odd)]:border-line max-md:[&>*:nth-child(-n+2)]:border-b max-md:[&>*:nth-child(-n+2)]:border-line`}
    >
      {cells.map((c) => (
        <div
          key={c.id}
          className="flex min-w-0 flex-col gap-1 px-6 py-5 max-sm:gap-0.5 max-sm:px-4 max-sm:py-3"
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
      <div className="flex min-w-0 flex-col gap-1 px-6 py-5 max-sm:gap-0.5 max-sm:px-4 max-sm:py-3">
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
        <span className="live-dot size-1.5 shrink-0 rounded-full bg-sheltered" aria-hidden="true" />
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
                en="A caretaker sets how many blankets and jackets the shelter needs, and the ask shows here within 5 seconds. Until then the bundles below wait at their collection points."
                hi="देखभालकर्ता बताते हैं कि रैन बसेरे को कितने कंबल और जैकेट चाहिए, और माँग 5 सेकंड में यहाँ दिखती है। तब तक नीचे के बंडल अपने संग्रह केंद्रों पर इंतज़ार करते हैं।"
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
          className="grid grid-cols-2 max-lg:grid-cols-1 [&>li]:border-t-0 [&>li]:border-b [&>li]:border-line lg:[&>li:nth-child(odd)]:border-r"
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

function Points({ data }: { data: Board }) {
  return (
    <section aria-labelledby="points-label" className="flex flex-col gap-3">
      <h2 id="points-label" className="type-label px-1 text-text-2">
        <T en="Collection points" hi="संग्रह केंद्र" />
      </h2>
      {data.points.length === 0 ? (
        <div className={`${PANEL} type-body-sm p-6 text-text-2`}>
          <T
            en="No collection point is open yet. They show here once the stock is loaded."
            hi="अभी कोई संग्रह केंद्र खुला नहीं है। स्टॉक डलते ही वे यहाँ दिखेंगे।"
          />
        </div>
      ) : (
        <div className="grid grid-cols-3 items-stretch gap-6 max-lg:grid-cols-1">
          {data.points.map((p) => {
            const waiting = p.bundles
              .filter((b) => b.status === "AVAILABLE")
              .reduce((n, b) => n + b.size, 0);
            return (
              <section
                key={p.id}
                className={`${PANEL} flex flex-col overflow-hidden`}
                data-testid="point"
              >
                <div className="flex items-start justify-between gap-3 px-5 py-4 max-sm:px-4">
                  <div className="min-w-0">
                    <h3 className="type-heading">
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
                  <span className="type-caption shrink-0 rounded-full bg-surface-sunken px-2.5 py-1 whitespace-nowrap text-text-2 shadow-[0_0_0_1px_var(--line)]">
                    <span className="text-text tabular-nums">{waiting}</span>{" "}
                    <T en="waiting" hi="इंतज़ार में" />
                  </span>
                </div>
                {p.bundles.length === 0 ? (
                  <p className="type-caption flex-1 border-t border-line px-5 py-4 text-text-3 max-sm:px-4">
                    <T en="Nothing here right now." hi="अभी यहाँ कुछ नहीं है।" />
                  </p>
                ) : (
                  <ul className="flex-1">
                    {p.bundles.map((b) => (
                      <BundleRow key={b.id} bundle={b} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
