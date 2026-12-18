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
            <div className="flex flex-wrap gap-3 max-sm:flex-col">
              <PrimaryLink href="/blankets/give" size="lg">
                <T fixed en="Give a blanket" hi="कंबल दीजिए" />
                <Arrow />
              </PrimaryLink>
              <SecondaryLink href="/volunteer" size="lg">
                <T fixed en="Carry a bundle" hi="बंडल पहुँचाइए" />
              </SecondaryLink>
            </div>
          }
          aside={
            failed ? undefined : data ? (
              <Totals data={data} />
            ) : (
              <Skeleton className="h-[136px] w-[368px] rounded-panel max-lg:w-full" />
            )
          }
        />
        <div className={CONTAINER}>
          <div className="mt-7 grid grid-cols-[minmax(0,1fr)_368px] items-stretch gap-6 pb-20 max-lg:grid-cols-1">
            {failed ? (
              <div className="col-span-full">
                <ErrorState>
                  <T
                    en="The board did not load. Basera tries again every 5 seconds."
                    hi="बोर्ड लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
                  />
                </ErrorState>
              </div>
            ) : !data ? (
              <>
                <Skeleton className="h-[420px] rounded-panel" />
                <Skeleton className="h-[420px] rounded-panel" />
              </>
            ) : (
              <>
                <Needs data={data} />
                <Points data={data} />
              </>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// The three numbers of the night. Each one is the sum of the bundles.
function Totals({ data }: { data: Board }) {
  const cell = (n: number, en: string, hi: string, source: { en: string; hi: string }) => (
    <div className="flex min-w-0 flex-1 flex-col gap-1 px-5 py-4 max-sm:px-4">
      <span className="num-lg" data-testid={`total-${en.toLowerCase().replace(/ /g, "-")}`}>
        {n}
      </span>
      <span className="type-caption text-text-2">
        <T en={en} hi={hi} />
        <DataTag tag="LIVE" source={source} />
      </span>
    </div>
  );
  const sum = { en: "The sum of the bundles in that state", hi: "उस हालत के बंडलों का जोड़" };
  return (
    <div className={`${PANEL} w-[368px] shrink-0 max-lg:w-full`} data-testid="blanket-totals">
      <div className="flex divide-x divide-line">
        {cell(data.totals.waiting, "Waiting", "इंतज़ार में", sum)}
        {cell(data.totals.onTheWay, "On the way", "रास्ते में", sum)}
        {cell(data.totals.delivered, "Delivered tonight", "आज रात पहुँचे", sum)}
      </div>
      <p className="type-caption border-t border-line px-5 py-3 text-text-3 max-sm:px-4">
        <T
          en={
            <>
              Van crews also handed out{" "}
              <span className="text-text tabular-nums">{data.handedOut.blankets}</span> on the
              street tonight.
            </>
          }
          hi={
            <>
              वैन क्रू ने आज रात सड़क पर{" "}
              <span className="text-text tabular-nums">{data.handedOut.blankets}</span> और बाँटे।
            </>
          }
        />
        <DataTag tag={data.handedOut.tag} source="Counted from tonight's reports" />
      </p>
    </div>
  );
}

function Needs({ data }: { data: Board }) {
  return (
    <section
      aria-labelledby="needs-label"
      className={`${PANEL} flex min-w-0 flex-col overflow-hidden`}
    >
      <div className="flex min-h-11 items-center gap-3 border-b border-line px-5 py-2 max-sm:px-4">
        <span className="live-dot size-1.5 shrink-0 rounded-full bg-sheltered" aria-hidden="true" />
        <h2 id="needs-label" className="type-label text-text-2">
          <T en="What shelters asked for tonight" hi="आज रात रैन बसेरों ने क्या माँगा" />
        </h2>
      </div>
      {data.needs.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
          <WarmGift className="h-auto w-[240px]" />
          <p className="type-body-sm max-w-[34em] text-text-2">
            <T
              en="No shelter has asked for blankets or jackets yet tonight. A caretaker sets the ask from the shelter screen, and it shows here straight away."
              hi="आज रात अभी किसी रैन बसेरे ने कंबल या जैकेट नहीं माँगे। देखभालकर्ता अपनी स्क्रीन से माँग दर्ज करते हैं, और वह तुरंत यहाँ दिखती है।"
            />
          </p>
        </div>
      ) : (
        <ul className="flex flex-col" data-testid="needs">
          {data.needs.map((n) => (
            <NeedBar key={`${n.code}-${n.item}`} need={n} />
          ))}
        </ul>
      )}
      <p className="type-caption mt-auto border-t border-line px-5 py-3 text-text-3 max-sm:px-4">
        <T
          en="A shelter never receives more than its caretaker asked for."
          hi="किसी रैन बसेरे को उसकी माँग से ज़्यादा कभी नहीं भेजा जाता।"
        />
      </p>
    </section>
  );
}

function Points({ data }: { data: Board }) {
  return (
    <aside className="flex flex-col gap-4" aria-label="Collection points">
      {data.points.length === 0 ? (
        <div className={`${PANEL} type-body-sm flex-1 p-5 text-text-2`}>
          <T
            en="No collection point is open yet. They show here once the stock is loaded."
            hi="अभी कोई संग्रह केंद्र खुला नहीं है। स्टॉक डलते ही वे यहाँ दिखेंगे।"
          />
        </div>
      ) : (
        data.points.map((p) => (
          <section key={p.id} className={`${PANEL} overflow-hidden`} data-testid="point">
            <div className="px-5 py-4 max-sm:px-4">
              <p className="type-label text-text-3">
                <T en="Collection point" hi="संग्रह केंद्र" />
                <DataTag
                  tag={p.tag}
                  source={{
                    en: "A simulated collection point at a public place",
                    hi: "एक सार्वजनिक जगह पर सिम्युलेटेड संग्रह केंद्र",
                  }}
                />
              </p>
              <h2 className="type-heading mt-1">
                <T en={p.name} hi={p.nameHi} />
              </h2>
              <p className="type-caption mt-0.5 text-text-2">{p.landmark}</p>
            </div>
            {p.bundles.length === 0 ? (
              <p className="type-caption border-t border-line px-5 py-3 text-text-3 max-sm:px-4">
                <T en="Nothing here right now." hi="अभी यहाँ कुछ नहीं है।" />
              </p>
            ) : (
              <ul>
                {p.bundles.map((b) => (
                  <BundleRow key={b.id} bundle={b} />
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </aside>
  );
}
