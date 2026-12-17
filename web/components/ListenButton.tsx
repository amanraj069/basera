"use client";

import { useRef, useState } from "react";
import { SpeakerHigh, Pause } from "@phosphor-icons/react";
import { getJson } from "@/lib/api";
import { SecondaryButton, TwoLine } from "./Buttons";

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
      await el.play();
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

  const Icon = state === "playing" ? Pause : SpeakerHigh;
  return (
    <div className="flex flex-col gap-2">
      <SecondaryButton
        type="button"
        onClick={onClick}
        disabled={state === "loading"}
        aria-pressed={state === "playing"}
        className="self-start"
      >
        <Icon size={20} aria-hidden="true" className="text-text-2" />
        <TwoLine
          hi={state === "playing" ? "रोकें" : "हिंदी में सुनें"}
          en={
            state === "loading"
              ? "Loading audio"
              : state === "playing"
                ? "Pause"
                : "Listen in Hindi"
          }
        />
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
        <p role="alert" className="type-body-sm text-text-2">
          Audio did not load. The numbers on this page are the same ones it reads.
        </p>
      )}
    </div>
  );
}
