"use client";

import useSWR from "swr";
import { getJson, type Tonight } from "@/lib/api";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { FreeBedsHero } from "@/components/FreeBedsHero";
import { ShelterRow } from "@/components/ShelterRow";
import { ListenButton } from "@/components/ListenButton";
import { PrimaryLink } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { ErrorState, Skeleton } from "@/components/States";
import { CONTAINER } from "@/components/Page";
import { CompactHead, PANEL } from "@/components/public/Head";
import { ColdPill } from "@/components/public/ColdPill";
import { SceneTile } from "@/components/public/Scenes";
import { Snowflake } from "@/components/Snowflake";

const ORIGIN = "kashmere-gate";

export default function TonightPage() {
  const { data, error } = useSWR<Tonight>(`/tonight?origin=${ORIGIN}`, getJson, {
    refreshInterval: 5000,
  });
  const failed = Boolean(error) && !data;

  return (
    <>
      <SiteHeader />
      <main className="flex flex-col sm:min-h-[calc(100dvh-65px)]">
        {/* The head holds the cold check. The total sits on the shelter panel. */}
        <CompactHead
          title={<T en="Free beds tonight" hi="आज रात के खाली बिस्तर" />}
          lead={
            <T
              en="Free beds at the night shelters nearest Kashmere Gate, checked again every 5 seconds."
              hi="कश्मीरी गेट के सबसे पास के रैन बसेरों में खाली बिस्तर, हर 5 सेकंड में फिर से जाँचे गए।"
            />
          }
          aside={
            failed ? undefined : data ? (
              <ColdPill check={data.coldCheck} />
            ) : (
              <Skeleton className="h-[112px] w-[368px] rounded-panel max-lg:w-full" />
            )
          }
        />
        <div className={`${CONTAINER} flex flex-1 flex-col`}>
          <div className="mt-7 grid flex-1 grid-cols-[minmax(0,1fr)_368px] items-stretch gap-6 pb-10 max-lg:grid-cols-1">
            <div className="flex min-w-0 flex-col">
              {failed ? (
                <ErrorState>
                  <T
                    en="Tonight's numbers did not load. Basera tries again every 5 seconds. You can still report someone outside."
                    hi="आज रात की संख्याएँ लोड नहीं हुईं। बसेरा हर 5 सेकंड में फिर कोशिश करता है। आप फिर भी बाहर सो रहे व्यक्ति की सूचना दे सकते हैं।"
                  />
                </ErrorState>
              ) : !data ? (
                <Loading />
              ) : data.shelters.length === 0 ? (
                <Empty data={data} />
              ) : (
                <ShelterList data={data} />
              )}
            </div>
            <aside className="flex flex-col">
              <ReportSection data={data} />
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// The list's own shape while the first numbers load.
function Loading() {
  return (
    <div className={`${PANEL} flex-1 overflow-hidden`} data-testid="loading">
      <div className="flex h-11 items-center justify-between gap-4 border-b border-line px-5 max-sm:px-4">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-24 max-sm:hidden" />
      </div>
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="flex min-h-[52px] items-center gap-4 border-b border-line px-5 last:border-b-0 max-sm:px-4"
        >
          <Skeleton className="size-7 rounded-full max-sm:hidden" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="ml-auto h-8 w-12" />
        </div>
      ))}
    </div>
  );
}

// Before 22:00 no caretaker has set a number. Say when the list fills in.
function Empty({ data }: { data: Tonight }) {
  return (
    <div
      className={`${PANEL} flex flex-1 flex-col items-center justify-center gap-5 px-6 py-10 text-center max-sm:gap-4 max-sm:px-4 max-sm:py-6`}
    >
      <SceneTile id="beds" className="aspect-[16/9] w-[240px] max-sm:w-[190px]" />
      <p className="type-body-sm max-w-[34em] text-text-2">
        <T
          en={`No shelter near ${data.origin.name} has a free bed count for tonight yet. Caretakers set tonight's free beds at 22:00 and this list fills in then.`}
          hi={`${data.origin.nameHi} के पास किसी आश्रय की आज रात की खाली बिस्तर संख्या अभी नहीं है। देखभालकर्ता रात 10 बजे संख्या दर्ज करते हैं, तब यह सूची भरती है।`}
        />
      </p>
    </div>
  );
}

function ShelterList({ data }: { data: Tonight }) {
  return (
    <div className={`${PANEL} flex flex-1 flex-col overflow-hidden`}>
      <FreeBedsHero
        total={data.freeBedsNear.total}
        tag={data.freeBedsNear.tag}
        shelters={data.freeBedsNear.shelters}
        originName={data.origin.name}
        originNameHi={data.origin.nameHi}
      >
        <ListenButton origin={data.origin.id} />
      </FreeBedsHero>
      <section aria-labelledby="shelters-label" className="flex flex-1 flex-col">
        <div className="flex min-h-11 items-center gap-4 border-b border-line px-5 py-2 max-sm:px-4">
          <span
            className="live-dot size-1.5 shrink-0 rounded-full bg-sheltered"
            aria-hidden="true"
          />
          <h2 id="shelters-label" className="type-label min-w-0 flex-1 text-text-2">
            <T
              en={`Nearest by drive time from ${data.origin.name}`}
              hi={`${data.origin.nameHi} से गाड़ी के समय के हिसाब से सबसे पास`}
            />
          </h2>
          <span className="type-caption w-[72px] shrink-0 text-right text-text-3 max-sm:hidden">
            <T en="Drive" hi="गाड़ी से" />
          </span>
          <span className="type-caption w-[64px] shrink-0 text-right text-text-3 max-sm:hidden">
            <T en="Free beds" hi="खाली बिस्तर" />
          </span>
          <DataTag
            tag="ESTIMATE"
            align="end"
            source="Drive times by car from Amazon Location, worked out once tonight"
          />
        </div>
        <ul>
          {data.shelters.map((s, i) => (
            <ShelterRow key={s.code} s={s} i={i} />
          ))}
        </ul>
        <p className="type-caption mt-auto flex items-center gap-2 border-t border-line px-6 py-3.5 text-text-3 max-sm:px-4">
          <Snowflake size={14} />
          <T
            en="Caretakers set each count at 22:00. A bed is counted only when a caretaker confirms it."
            hi="देखभालकर्ता रात 10 बजे हर संख्या दर्ज करते हैं। बिस्तर तभी गिना जाता है जब देखभालकर्ता पुष्टि करे।"
          />
        </p>
      </section>
    </div>
  );
}

function ReportSection({ data }: { data?: Tonight }) {
  const r = data?.reportsTonight;
  return (
    <section aria-labelledby="report-label" className={`${PANEL} flex flex-1 flex-col p-4`}>
      <SceneTile id="report" className="aspect-[16/9] w-full max-sm:hidden" />
      <h2 id="report-label" className="type-heading mt-4 max-sm:mt-0">
        <T en="See someone sleeping outside in the cold?" hi="ठंड में किसी को बाहर सोते देखा?" />
      </h2>
      {r && (
        <p className="type-body-sm mt-1 text-text-2" data-testid="reports-tonight">
          {r.reports === 0 ? (
            <span>
              <T
                en="No one reported outside yet tonight."
                hi="आज रात अभी तक किसी की सूचना नहीं आई।"
              />
            </span>
          ) : (
            <span>
              <span className="font-[500] text-text tabular-nums" data-testid="reported-people">
                {r.people}
              </span>{" "}
              <T
                en={
                  <>
                    {r.people === 1 ? "person" : "people"} reported outside tonight in{" "}
                    <span className="font-[500] text-text tabular-nums">{r.reports}</span>{" "}
                    {r.reports === 1 ? "report" : "reports"}.
                  </>
                }
                hi={
                  <>
                    {r.people === 1 ? "व्यक्ति" : "लोग"} आज रात बाहर बताए गए,{" "}
                    <span className="font-[500] text-text tabular-nums">{r.reports}</span> सूचनाओं में।
                  </>
                }
              />
            </span>
          )}
          <DataTag tag="LIVE" source="Reports filed on this page tonight" />
        </p>
      )}
      <div className="min-h-4 flex-1" />
      <PrimaryLink href="/report" className="w-full">
        <T en="Report someone outside" hi="बाहर सो रहे व्यक्ति की सूचना दें" />
        <Arrow />
      </PrimaryLink>
    </section>
  );
}
