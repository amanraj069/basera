"use client";

import { useState } from "react";
import useSWR from "swr";
import { istTime } from "@/lib/api";
import { getAuthed } from "@/lib/session";
import type { OfficerReport } from "@/lib/night";
import { Spinner } from "@/components/Buttons";
import { Icon } from "@/components/icons/Icon";
import { T } from "@/components/T";
import { useLang } from "@/lib/lang";

// The box that opens on the map above a report: when it came in, how many
// people, the landmark note, and the photo of the spot when there is one. The photo had every
// face covered before it was saved, and its link lasts 15 minutes.
export function ReportCallout({ report, onClose }: { report: OfficerReport; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-label="Report"
      data-testid="report-callout"
      className="callout-in relative w-[272px] cursor-default rounded-panel bg-panel text-left shadow-[0_0_0_1px_var(--line-strong),var(--sh-md)] max-sm:w-[248px]"
    >
      <div className="flex items-center gap-2 py-2 pr-2 pl-3.5">
        <p className="type-label min-w-0 flex-1 truncate">
          <T en="Report" hi="सूचना" />
          {report.at && (
            <span className="ml-2 font-mono font-[400] text-text-2 tabular-nums">
              {istTime(report.at)}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          data-testid="callout-close"
          className="grid size-8 place-items-center rounded-control text-text-2 transition-colors duration-150 hover:bg-surface-sunken hover:text-text"
        >
          <Icon name="close" size={16} />
          <span className="sr-only">
            <T en="Close" hi="बंद करें" />
          </span>
        </button>
      </div>

      {report.hasPhoto && report.id ? (
        <CalloutPhoto id={report.id} />
      ) : (
        <p className="type-caption mx-2 flex items-center gap-2 rounded-tile bg-surface-sunken px-3 py-3 text-text-2">
          <Icon name="no-photo" size={16} />
          <T en="No photo came with this report." hi="इस सूचना के साथ फ़ोटो नहीं आई।" />
        </p>
      )}

      {report.note && (
        <p
          className="type-body-sm mx-3.5 mt-2 flex items-start gap-2 text-text"
          data-testid="callout-note"
        >
          <span className="mt-0.5 shrink-0 text-text-2">
            <Icon name="pin" size={16} />
          </span>
          <span className="line-clamp-2">{report.note}</span>
        </p>
      )}

      <dl className="type-caption grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 px-3.5 pt-2 pb-2.5 text-text-2">
        <dt>
          <T en="People" hi="लोग" />
        </dt>
        <dd className="text-right text-text tabular-nums">{report.people}</dd>
        <dt>
          <T en="Area" hi="इलाक़ा" />
        </dt>
        <dd className="truncate text-right text-text" title={report.area ?? undefined}>
          {report.area ? (
            <T en={`Near ${report.area}`} hi={`${report.area} के पास`} />
          ) : (
            <span className="font-mono tabular-nums">
              {report.lat.toFixed(2)}, {report.lng.toFixed(2)}
            </span>
          )}
        </dd>
      </dl>

      {/* The small tail that points at the spot. */}
      <span
        aria-hidden="true"
        className="absolute -bottom-[6px] left-[var(--tail,50%)] size-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-panel shadow-[1px_1px_0_var(--line-strong)] group-data-[tail=off]:hidden"
      />
    </div>
  );
}

function CalloutPhoto({ id }: { id: string }) {
  const { data, error } = useSWR<{ url: string }>(`/night/reports/${id}/photo`, getAuthed, {
    revalidateOnFocus: false,
    refreshInterval: 0,
  });
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const lang = useLang();

  if (error || broken)
    return (
      <p
        role="alert"
        className="type-caption mx-2 rounded-tile bg-surface-sunken px-3 py-3 text-text-2"
      >
        <T
          en="The photo did not load. It may have been removed with its report."
          hi="फ़ोटो लोड नहीं हुई। हो सकता है वह अपनी सूचना के साथ हट गई हो।"
        />
      </p>
    );

  return (
    <figure className="mx-2" data-testid="report-photo">
      <div className="relative h-[136px] overflow-hidden rounded-tile bg-surface-sunken shadow-[inset_0_0_0_1px_var(--line)]">
        {!ready && (
          <p
            role="status"
            className="type-caption skeleton absolute inset-0 grid place-items-center text-text-2"
          >
            <span className="inline-flex items-center gap-2">
              <Spinner />
              <T en="Loading the photo" hi="फ़ोटो लोड हो रही है" />
            </span>
          </p>
        )}
        {data && (
          <a href={data.url} target="_blank" rel="noreferrer" className="block h-full w-full">
            <img
              src={data.url}
              onLoad={() => setReady(true)}
              onError={() => setBroken(true)}
              alt={
                lang === "hi"
                  ? "सूचना के साथ आई जगह की फ़ोटो"
                  : "The photo of the spot sent with the report"
              }
              className={`h-full w-full object-cover transition-opacity duration-300 ${
                ready ? "opacity-100" : "opacity-0"
              }`}
            />
          </a>
        )}
      </div>
      <figcaption className="type-caption mt-1.5 flex items-center gap-1.5 px-1.5 text-text-2">
        <Icon name="no-photo" size={16} />
        <T en="Every face was covered before saving" hi="सेव होने से पहले हर चेहरा ढका गया" />
      </figcaption>
    </figure>
  );
}
