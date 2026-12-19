"use client";

import { useRef, useState } from "react";
import { Icon } from "./icons/Icon";
import { getJson } from "@/lib/api";
import { SecondaryButton } from "./Buttons";
import { T } from "./T";

type State = "idle" | "loading" | "playing" | "paused" | "error";

// Plays the Hindi summary that Polly reads from tonight's numbers.
export function ListenButton({ origin }: { origin: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<State>("idle");

  async function onClick() {
    const el = audio.current!;
    if (state === "playing") {
      el.pause();
      return;
    }
    if (state === "paused") {
      try {
        await el.play();
      } catch {
        setState("error");
      }
      return;
    }
    setState("loading");
    try {
      const { url } = await getJson<{ url: string }>(`/audio?origin=${origin}`);
      el.src = url;
      await el.play();
    } catch {
      setState("error");
    }
  }

  const icon = state === "playing" ? "pause" : "speaker";
  return (
    <div className="flex min-w-0 flex-col items-end gap-2">
      <SecondaryButton
        type="button"
        onClick={onClick}
        disabled={state === "loading"}
        aria-pressed={state === "playing"}
      >
        <Icon name={icon} size={20} className="text-text-2" />
        {state === "loading" ? (
          <T en="Loading audio" hi="आवाज़ लोड हो रही है" />
        ) : state === "playing" ? (
          <>
            <T en="Pause" hi="रोकें" />
            <span aria-hidden="true" className="flex h-4 items-end gap-[2px]">
              {[6, 12, 16, 9].map((h, i) => (
                <span
                  key={h}
                  className="vig-wave w-[2px] rounded-full bg-brand"
                  style={{ height: h, animationDelay: `${i * 0.14}s` }}
                />
              ))}
            </span>
          </>
        ) : (
          <T en="Listen in Hindi" hi="हिंदी में सुनें" />
        )}
      </SecondaryButton>
      <audio
        ref={audio}
        data-testid="hindi-audio"
        onPlaying={() => setState("playing")}
        onPause={() => setState("paused")}
        onEnded={() => setState("idle")}
        onError={() => setState("error")}
      />
      {state === "error" && (
        <p role="alert" className="type-caption max-w-[200px] text-right text-text-2">
          <T
            en="Audio did not load. The numbers on this page are the same ones it reads."
            hi="आवाज़ लोड नहीं हुई। इस पेज की संख्याएँ वही हैं जो यह पढ़ता है।"
          />
        </p>
      )}
    </div>
  );
}
