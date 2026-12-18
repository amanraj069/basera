"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";
import type { Briefing } from "@/lib/night";
import { DataTag } from "./DataTag";
import { SecondaryButton } from "./Buttons";
import { T } from "./T";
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
      className="flex flex-col gap-3 rounded-panel bg-panel p-5"
      aria-labelledby="briefing-label"
      data-testid="briefing-card"
      data-source={briefing.source}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="briefing-label" className="type-heading">
          <T en="Tonight's briefing" hi="आज रात की ब्रीफ़िंग" />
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
            className="self-start bg-surface"
          >
            {state === "playing" ? (
              <Pause size={20} aria-hidden="true" className="text-text-2" />
            ) : (
              <Play size={20} aria-hidden="true" className="text-text-2" />
            )}
            {state === "playing" ? (
              <T en="Pause" hi="रोकें" />
            ) : (
              <T en="Play briefing" hi="ब्रीफ़िंग सुनें" />
            )}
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
      {/* The briefing is written and spoken in Hindi. In English the text stays
          one tap away instead of mixing scripts on the screen. */}
      <div data-testid="briefing-text">
        <p data-l="hi" lang="hi" className="type-heading font-[500]">
          {briefing.text}
        </p>
        <details data-l="en" className="type-body-sm text-text-2">
          <summary className="cursor-pointer rounded-control font-[500] text-text">
            Show the Hindi text, as the crew hears it
          </summary>
          <p lang="hi" className="mt-2 text-text">
            {briefing.text}
          </p>
        </details>
      </div>
      {model ? (
        <p
          className="type-body-sm flex items-center gap-2 text-text-2"
          data-testid="briefing-checked"
        >
          <StateGlyph state="sheltered" />
          <T en="Checked against tonight's numbers" hi="आज रात की संख्याओं से जाँचा गया" />
        </p>
      ) : (
        <p
          className="type-body-sm flex items-center gap-2 text-waiting"
          data-testid="briefing-template"
        >
          <StateGlyph state="waiting" />
          <T
            en={`Template used. ${briefing.why ?? "The written briefing had a wrong number."}`}
            hi={`टेम्पलेट इस्तेमाल हुआ। ${
              briefing.why === "The writing service did not answer."
                ? "लिखने वाली सेवा ने जवाब नहीं दिया।"
                : "लिखी गई ब्रीफ़िंग में एक संख्या गलत थी।"
            }`}
          />
        </p>
      )}
      {state === "error" && (
        <p role="alert" className="type-body-sm text-text-2">
          <T
            en="Audio did not load. The text above is the same briefing."
            hi="आवाज़ लोड नहीं हुई। ऊपर का पाठ वही ब्रीफ़िंग है।"
          />
        </p>
      )}
    </section>
  );
}
