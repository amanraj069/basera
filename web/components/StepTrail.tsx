import { istTime } from "@/lib/api";
import { escalationWords, reasonWords, type HistoryEntry, type Stop } from "@/lib/night";
import type { Words } from "@/lib/lang";
import { T, W } from "./T";
import { StateGlyph } from "./StateGlyph";
import { Countdown } from "./Countdown";

type Kind =
  "done" | "current" | "sheltered" | "refused" | "medical" | "escalated" | "revisit" | "todo";

interface Step {
  name: Words;
  kind: Kind;
  at?: string;
  note?: Words;
}

const timeOf = (h: HistoryEntry[] | undefined, step: string) =>
  h?.filter((e) => e.step === step).at(-1)?.at;

// Builds the four steps, ending early for a refusal or a medical handoff.
export function stepsOf(stop: Stop, revisit?: Stop): Step[] {
  const h = stop.history;
  const s = stop.state;
  const order = ["approved", "accepted", "picked_up", "sheltered"];
  const reached = order.indexOf(s === "planned" ? "" : s);
  // After the run is accepted, later stops wait their turn: Picked up is
  // current only for the stop the crew is at now.
  const waiting = s !== "accepted" || stop.awaitKind === "atstop";
  const kindAt = (i: number): Kind =>
    i <= reached ? "done" : i === reached + 1 && waiting ? "current" : "todo";
  const steps: Step[] = [
    { name: { en: "Approved", hi: "मंज़ूर" }, kind: kindAt(0), at: timeOf(h, "approved") },
    { name: { en: "Accepted", hi: "स्वीकार" }, kind: kindAt(1), at: timeOf(h, "accepted") },
    { name: { en: "Picked up", hi: "गाड़ी में बैठाया" }, kind: kindAt(2), at: timeOf(h, "picked up") },
    {
      name: { en: "Sheltered", hi: "आश्रय में" },
      kind: s === "sheltered" ? "sheltered" : kindAt(3),
      at: timeOf(h, "dropped at shelter") ?? timeOf(h, "bed given"),
    },
  ];
  if (s === "planned") steps[0]!.kind = "current";

  const ended = (kind: Kind, note?: Words): Step[] => [
    { ...steps[0]!, kind: "done" },
    { ...steps[1]!, kind, note, at: steps[1]!.at },
  ];
  if (s === "medical") return ended("medical", { en: "Medical handoff", hi: "मेडिकल मदद" });
  if (s === "refused" || s === "revisit_queued") {
    const r = reasonWords(stop.refusalReason);
    const out = ended("refused", {
      en: `Refused, ${r.en.toLowerCase()}`,
      hi: `मना किया, ${r.hi}`,
    });
    if (s === "revisit_queued") {
      out.push({
        name: { en: "Revisit", hi: "दोबारा" },
        kind:
          revisit && revisit.state !== "accepted"
            ? revisit.state === "sheltered"
              ? "sheltered"
              : "done"
            : "revisit",
        at: timeOf(h, "revisit queued"),
        note: revisit?.refusalReason ? reasonWords(revisit.refusalReason) : undefined,
      });
    }
    return out;
  }
  if (s === "escalated") {
    const i = Math.max(
      0,
      steps.findIndex((x) => x.kind === "current" || x.kind === "todo"),
    );
    return steps.map((x, j) =>
      j === i
        ? {
            ...x,
            kind: "escalated",
            note: stop.escalatedBecause ? escalationWords(stop.escalatedBecause) : undefined,
          }
        : j > i
          ? { ...x, kind: "todo" }
          : x,
    );
  }
  return steps;
}

function Square({ kind }: { kind: Kind }) {
  if (kind === "done") return <span className="block size-3 bg-text" />;
  if (kind === "sheltered") return <span className="block size-3 bg-sheltered" />;
  if (kind === "current")
    return <span className="block size-3 border border-waiting bg-waiting-tint" />;
  if (kind === "todo")
    return <span className="block size-3 border border-line-strong bg-surface" />;
  const map = {
    refused: "refused",
    medical: "medical",
    escalated: "escalated",
    revisit: "revisit",
  } as const;
  return (
    <span className="flex size-3 items-center justify-center bg-surface">
      <StateGlyph state={map[kind]} size={12} />
    </span>
  );
}

// Approved, Accepted, Picked up, Sheltered. Horizontal on wide screens.
export function StepTrail({
  stop,
  revisit,
  vertical = false,
}: {
  stop: Stop;
  revisit?: Stop;
  vertical?: boolean;
}) {
  const steps = stepsOf(stop, revisit);
  const deadline = stop.awaitDeadline;
  const countdownLabel: Words | null =
    stop.awaitKind === "confirm"
      ? { en: "Reroutes in", hi: "आगे भेजने में" }
      : stop.awaitKind === "atstop"
        ? { en: "Escalates in", hi: "ऊपर भेजने में" }
        : null;
  return (
    <ol
      className={vertical ? "flex flex-col gap-0" : "grid auto-cols-fr grid-flow-col gap-0"}
      aria-label={`Stop ${stop.van}.${stop.stop} steps`}
      data-testid="step-trail"
    >
      {steps.map((st, i) => (
        <li
          key={st.name.en}
          className={
            vertical ? "relative flex gap-3 pb-4 last:pb-0" : "relative flex flex-col gap-2 pr-2"
          }
          data-step={st.name.en}
          data-kind={st.kind}
        >
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={
                vertical
                  ? "absolute top-3 left-[5.5px] h-[calc(100%-12px)] w-px bg-line-strong"
                  : "absolute top-[5.5px] left-3 h-px w-[calc(100%-12px)] bg-line-strong"
              }
            />
          )}
          <span className="relative z-10">
            <Square kind={st.kind} />
          </span>
          <span className="flex flex-col">
            <span className="type-body-sm font-[500]">
              <W w={st.name} />
            </span>
            <span className="type-mono text-text-2">
              {st.at ? istTime(st.at) : st.kind === "current" ? <T en="now" hi="अभी" /> : ""}
            </span>
            {st.note && (
              <span className="type-body-sm text-text-2">
                <W w={st.note} />
              </span>
            )}
            {st.kind === "current" && deadline && countdownLabel && (
              <Countdown deadline={deadline} label={countdownLabel} />
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
