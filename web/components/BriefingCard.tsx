"use client";

import { useRef, useState } from "react";
import { Icon } from "./icons/Icon";
import type { Briefing } from "@/lib/night";
import { DataTag } from "./DataTag";
import { Snowflake } from "./Snowflake";
import { T } from "./T";
import { useLang } from "@/lib/lang";
import { PANEL, WELL } from "./field/Screen";

type Playing = "idle" | "playing" | "paused" | "error";

const BARS = [8, 16, 10, 20, 12];

// The audio link is signed again on every poll. Its path names the file.
const fileOf = (url: string | null) => url?.split("?")[0] ?? null;

// The crew's Hindi briefing. The model writes it, code checks every number,
// and the template stands in when the check fails.
export function BriefingCard({ briefing }: { briefing: Briefing }) {
  const lang = useLang();
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<Playing>("idle");
  // Keep one link while the briefing plays or sits paused, or every poll
  // would swap the source and the pause button would lose the audio. A new
  // file, or an idle player, takes the fresh link.
  const [src, setSrc] = useState(briefing.audioUrl);
  const idle = state === "idle" || state === "error";
  if (src !== briefing.audioUrl && (idle || fileOf(src) !== fileOf(briefing.audioUrl))) {
    setSrc(briefing.audioUrl);
  }
  const model = briefing.source === "model";
  const playing = state === "playing";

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
      className={`${PANEL} flex flex-col gap-3 p-4`}
      aria-labelledby="briefing-label"
      data-testid="briefing-card"
      data-source={briefing.source}
    >
      <div className="flex items-center gap-3">
        {src && (
          <>
            <button
              type="button"
              onClick={() => void toggle()}
              aria-pressed={playing}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-on-primary shadow-[var(--highlight),var(--sh-xs)] transition-[transform,background-color] duration-150 hover:bg-primary-hover active:scale-[0.96]"
            >
              <Icon name={playing ? "pause" : "play"} size={20} />
              <span className="sr-only">
                {playing ? <T en="Pause" hi="रोकें" /> : <T en="Play briefing" hi="ब्रीफ़िंग सुनें" />}
              </span>
            </button>
            <audio
              ref={audio}
              src={src}
              preload="none"
              data-testid="briefing-audio"
              onPlaying={() => setState("playing")}
              onPause={() => setState("paused")}
              onEnded={() => setState("idle")}
              onError={() => setState("error")}
            />
          </>
        )}
        <div className="min-w-0 flex-1">
          <h2 id="briefing-label" className="type-heading">
            <T en="Tonight's briefing" hi="आज रात की ब्रीफ़िंग" />
          </h2>
          {model ? (
            <p
              className="type-caption mt-0.5 flex items-center gap-1.5 text-text-2"
              data-testid="briefing-checked"
            >
              <Snowflake size={14} className="shrink-0 text-sheltered" />
              <T en="Checked against tonight's numbers" hi="आज रात की संख्याओं से जाँचा गया" />
            </p>
          ) : (
            // Screen readers only. The crew needs the briefing, not how it
            // was written.
            <p className="sr-only" data-testid="briefing-template">
              <span>
                <T
                  en={`Template used. ${briefing.why ?? "The written briefing had a wrong number."}`}
                  hi={`टेम्पलेट इस्तेमाल हुआ। ${
                    briefing.why === "The writing service did not answer."
                      ? "लिखने वाली सेवा ने जवाब नहीं दिया।"
                      : "लिखी गई ब्रीफ़िंग में एक संख्या गलत थी।"
                  }`}
                />
              </span>
            </p>
          )}
        </div>
        {/* Sound bars, only while the briefing plays. */}
        {playing && (
          <span className="flex h-5 shrink-0 items-center gap-[3px]" aria-hidden="true">
            {BARS.map((h, i) => (
              <span
                key={i}
                className="vig-wave w-[3px] rounded-full bg-brand"
                style={{ height: h, animationDelay: `${i * 0.14}s` }}
              />
            ))}
          </span>
        )}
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
      {/* The briefing is written and spoken in Hindi. In English the text stays
          one tap away instead of mixing scripts on the screen. */}
      <div
        className={`${WELL} p-3 focus-visible:outline-2 focus-visible:outline-brand lg:max-h-[168px] lg:overflow-y-auto`}
        data-testid="briefing-text"
        // The text scrolls on a wide screen, so the keyboard must reach it.
        tabIndex={0}
        role="group"
        aria-label={lang === "hi" ? "ब्रीफ़िंग का पाठ" : "Briefing text"}
      >
        <p data-l="hi" lang="hi" className="type-body">
          {briefing.text}
        </p>
        <details data-l="en" className="type-body-sm text-text-2">
          <summary className="type-label cursor-pointer rounded-control text-brand">
            Show the Hindi text, as the crew hears it
          </summary>
          <p lang="hi" className="type-body mt-2 text-text">
            {briefing.text}
          </p>
        </details>
      </div>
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
