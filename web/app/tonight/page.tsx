"use client";

import useSWR from "swr";
import { getJson, type Tonight } from "@/lib/api";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { T } from "@/components/T";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { FreeBedsHero } from "@/components/FreeBedsHero";
import { ShelterRow } from "@/components/ShelterRow";
import { ListenButton } from "@/components/ListenButton";
import { PrimaryLink } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { CONTAINER, PageHead } from "@/components/Page";

const ORIGIN = "kashmere-gate";

export default function TonightPage() {
  const { data, error } = useSWR<Tonight>(`/tonight?origin=${ORIGIN}`, getJson, {
    refreshInterval: 5000,
  });

  return (
    <>
      <SiteHeader />
      <main className={`${CONTAINER} pt-14 pb-24`}>
        <PageHead
          eyebrow={<T en="Near Kashmere Gate" hi="कश्मीरी गेट के पास" />}
          title={<T en="Free beds tonight" hi="आज रात के खाली बिस्तर" />}
          lead={
            <T
              en="Free beds at the nearest night shelters, checked again every 5 seconds."
              hi="सबसे पास के रैन बसेरों में खाली बिस्तर, हर 5 सेकंड में फिर से जाँचे गए।"
            />
          }
        />
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)_380px] items-start gap-6 max-lg:grid-cols-1">
          <div className="flex min-w-0 flex-col gap-6">
            {error && !data ? (
              <ErrorState>
                <T
                  en="Tonight's numbers did not load. Basera tries again every 5 seconds. You can still report someone outside."
                  hi="आज रात की संख्याएँ लोड नहीं हुईं। बसेरा हर 5 सेकंड में फिर कोशिश करता है। आप फिर भी बाहर सो रहे व्यक्ति की सूचना दे सकते हैं।"
                />
              </ErrorState>
            ) : !data ? (
              <Loading />
            ) : (
              <Full data={data} />
            )}
          </div>
          <aside className="lg:sticky lg:top-24">
            <ReportSection data={data} />
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function Loading() {
  return (
    <div className="flex flex-col gap-10" data-testid="loading">
      <Skeleton className="h-12 w-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-[72px] w-40" />
        <Skeleton className="h-5 w-full" />
      </div>
      <Skeleton className="h-14 w-44" />
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}

function Full({ data }: { data: Tonight }) {
  return (
    <>
      <ColdCheckLine check={data.coldCheck} />
      {data.shelters.length === 0 ? (
        <EmptyState>
          <T
            en={`No shelter near ${data.origin.name} has a free bed count for tonight yet. Caretakers set tonight's free beds at 22:00 and this list fills in then.`}
            hi={`${data.origin.nameHi} के पास किसी आश्रय की आज रात की खाली बिस्तर संख्या अभी नहीं है। देखभालकर्ता रात 10 बजे संख्या दर्ज करते हैं, तब यह सूची भरती है।`}
          />
        </EmptyState>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-5 p-6 max-sm:p-5">
              <FreeBedsHero
                total={data.freeBedsNear.total}
                tag={data.freeBedsNear.tag}
                shelters={data.freeBedsNear.shelters}
                originName={data.origin.name}
                originNameHi={data.origin.nameHi}
              />
              <ListenButton origin={data.origin.id} />
            </div>
            <section
              aria-labelledby="shelters-label"
              className="flex flex-col border-t border-line"
            >
              <div className="flex items-center justify-between gap-4 border-b border-line bg-panel px-6 py-2.5 max-sm:px-5">
                <h2 id="shelters-label" className="type-label text-text-2">
                  <T
                    en={`Nearest by drive time from ${data.origin.name}`}
                    hi={`${data.origin.nameHi} से गाड़ी के समय के हिसाब से सबसे पास`}
                  />
                </h2>
                <DataTag
                  tag="ESTIMATE"
                  align="end"
                  source="Drive times by car from Amazon Location, worked out once tonight"
                />
              </div>
              <ul className="px-6 max-sm:px-5">
                {data.shelters.map((s) => (
                  <ShelterRow key={s.code} s={s} />
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  );
}

function ReportSection({ data }: { data?: Tonight }) {
  const r = data?.reportsTonight;
  return (
    <section
      aria-labelledby="report-label"
      className="flex flex-col gap-4 rounded-panel border border-brand/20 bg-brand-tint p-6"
    >
      <h2 id="report-label" className="type-heading">
        <T en="See someone sleeping outside in the cold?" hi="ठंड में किसी को बाहर सोते देखा?" />
      </h2>
      {r && (
        <p className="type-body-sm flex flex-wrap items-center gap-2" data-testid="reports-tonight">
          {r.reports === 0 ? (
            <span>
              <T
                en="No one reported outside yet tonight."
                hi="आज रात अभी तक किसी की सूचना नहीं आई।"
              />
            </span>
          ) : (
            <span>
              <span className="font-mono" data-testid="reported-people">
                {r.people}
              </span>{" "}
              <T
                en={
                  <>
                    {r.people === 1 ? "person" : "people"} reported outside tonight in{" "}
                    <span className="font-mono">{r.reports}</span>{" "}
                    {r.reports === 1 ? "report" : "reports"}.
                  </>
                }
                hi={
                  <>
                    {r.people === 1 ? "व्यक्ति" : "लोग"} आज रात बाहर बताए गए,{" "}
                    <span className="font-mono">{r.reports}</span> सूचनाओं में।
                  </>
                }
              />
            </span>
          )}
          <DataTag tag="LIVE" source="Reports filed on this page tonight" />
        </p>
      )}
      <div>
        <PrimaryLink href="/report">
          <T en="Report someone outside" hi="बाहर सो रहे व्यक्ति की सूचना दें" />
        </PrimaryLink>
      </div>
    </section>
  );
}
