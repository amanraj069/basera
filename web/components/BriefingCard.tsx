"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";
import type { Briefing } from "@/lib/night";
import { DataTag } from "./DataTag";
import { SecondaryButton, TwoLine } from "./Buttons";
import { StateGlyph } from "./StateGlyph";

type Playing = "idle" | "playing" | "paused" | "error";

// The crew's Hindi briefing. The model writes it, code checks every number,
// and the template stands in when the check fails.
export function BriefingCard({ briefing }: { briefing: Briefing }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<Playing>("idle");
  const model = briefing.source === "model";

  async function toggle() {
    const el = audio.current!;
    if (state === "playing") {
      el.pause();
      return;
    }
    try {
      await el.play();
    } catch {
      setState("error");
    }
  }

  return (
    <section
      className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4"
      aria-labelledby="briefing-label"
      data-testid="briefing-card"
      data-source={briefing.source}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="briefing-label" className="flex flex-col">
          <span lang="hi" className="type-heading">
            आज रात की ब्रीफ़िंग
          </span>
          <span className="type-body-sm text-text-2">Tonight&apos;s briefing</span>
        </h2>
        <DataTag
          tag={briefing.tag}
          align="end"
          source={
            model
              ? "Written by Amazon Nova Micro from tonight's facts, then every number checked by code"
              : "Written by code from tonight's facts"
          }
        />
      </div>
      {briefing.audioUrl && (
        <>
          <SecondaryButton
            type="button"
            onClick={() => void toggle()}
            aria-pressed={state === "playing"}
            className="self-start"
          >
            {state === "playing" ? (
              <Pause size={20} aria-hidden="true" className="text-text-2" />
            ) : (
              <Play size={20} aria-hidden="true" className="text-text-2" />
            )}
            <TwoLine
              hi={state === "playing" ? "रोकें" : "ब्रीफ़िंग सुनें"}
              en={state === "playing" ? "Pause" : "Play briefing"}
            />
          </SecondaryButton>
          <audio
            ref={audio}
            src={briefing.audioUrl}
            preload="none"
            data-testid="briefing-audio"
            onPlaying={() => setState("playing")}
            onPause={() => setState("paused")}
            onEnded={() => setState("idle")}
            onError={() => setState("error")}
          />
        </>
      )}
      <p lang="hi" data-testid="briefing-text">
        {briefing.text}
      </p>
      {model ? (
        <p
          className="type-body-sm flex items-center gap-2 text-text-2"
          data-testid="briefing-checked"
        >
          <StateGlyph state="sheltered" />
          Checked against tonight&apos;s numbers
        </p>
      ) : (
        <p
          className="type-body-sm flex items-center gap-2 text-waiting"
          data-testid="briefing-template"
        >
          <StateGlyph state="waiting" />
          Template used. {briefing.why ?? "The written briefing had a wrong number."}
        </p>
      )}
      {state === "error" && (
        <p role="alert" className="type-body-sm text-text-2">
          Audio did not load. The text above is the same briefing.
        </p>
      )}
    </section>
  );
}
