"use client";

import Link from "next/link";
import useSWR from "swr";
import { getJson, type Tonight } from "@/lib/api";
import { TopBar } from "@/components/TopBar";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { FreeBedsHero } from "@/components/FreeBedsHero";
import { ShelterRow } from "@/components/ShelterRow";
import { ListenButton } from "@/components/ListenButton";
import { PrimaryLink, TwoLine } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { ThemeToggle } from "@/components/ThemeToggle";

const ORIGIN = "kashmere-gate";

export default function TonightPage() {
  const { data, error } = useSWR<Tonight>(`/tonight?origin=${ORIGIN}`, getJson, {
    refreshInterval: 5000,
  });

  return (
    <>
      <TopBar night={data?.night} />
      <main className="mx-auto flex max-w-[560px] flex-col gap-10 px-4 pt-14 pb-20">
        {error && !data ? (
          <ErrorState>
            Tonight&apos;s numbers did not load. Basera tries again every 5 seconds. You can still
            report someone outside.
          </ErrorState>
        ) : !data ? (
          <Loading />
        ) : (
          <Full data={data} />
        )}
        <ReportSection data={data} />
        <footer className="flex items-center justify-between border-t border-line pt-6">
          <Link href="/about" className="type-body-sm rounded-control underline underline-offset-4">
            How Basera works
          </Link>
          <ThemeToggle />
        </footer>
      </main>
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
          No shelter near {data.origin.name} has a free bed count for tonight yet. Caretakers set
          tonight&apos;s free beds at 22:00 and this list fills in then.
        </EmptyState>
      ) : (
        <>
          <FreeBedsHero
            total={data.freeBedsNear.total}
            tag={data.freeBedsNear.tag}
            shelters={data.freeBedsNear.shelters}
            originName={data.origin.name}
          />
          <ListenButton origin={data.origin.id} />
          <section aria-labelledby="shelters-label" className="flex flex-col gap-2">
            <div className="flex items-end justify-between gap-4 border-b border-line pb-2">
              <h2 id="shelters-label" className="type-label text-text-2">
                Nearest by drive time from {data.origin.name}
              </h2>
              <DataTag
                tag="ESTIMATE"
                align="end"
                source="Drive times by car from Amazon Location, worked out once tonight"
              />
            </div>
            <ul>
              {data.shelters.map((s) => (
                <ShelterRow key={s.code} s={s} />
              ))}
            </ul>
          </section>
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
      className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-5"
    >
      <h2 id="report-label" className="flex flex-col">
        <span lang="hi" className="type-heading">
          ठंड में किसी को बाहर सोते देखा?
        </span>
        <span className="type-body-sm text-text-2">See someone sleeping outside in the cold?</span>
      </h2>
      {r && (
        <p className="type-body-sm flex flex-wrap items-center gap-2" data-testid="reports-tonight">
          {r.reports === 0 ? (
            <span>No one reported outside yet tonight.</span>
          ) : (
            <span>
              <span className="font-mono" data-testid="reported-people">
                {r.people}
              </span>{" "}
              {r.people === 1 ? "person" : "people"} reported outside tonight in{" "}
              <span className="font-mono">{r.reports}</span>{" "}
              {r.reports === 1 ? "report" : "reports"}.
            </span>
          )}
          <DataTag tag="LIVE" source="Reports filed on this page tonight" />
        </p>
      )}
      <div>
        <PrimaryLink href="/report">
          <TwoLine hi="बाहर सो रहे व्यक्ति की सूचना दें" en="Report someone outside" />
        </PrimaryLink>
      </div>
    </section>
  );
}
