"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Spinner } from "@/components/Buttons";
import { T } from "@/components/T";
import { useLang } from "@/lib/lang";
import { shrinkPhoto, type Shrunk } from "@/lib/photo";

// An optional photo of the spot, so the crew can find it in the dark.
// Faces are covered on the server before the photo is saved.
export function PhotoField({
  photo,
  onChange,
  disabled,
}: {
  photo: Shrunk | null;
  onChange: (photo: Shrunk | null) => void;
  disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "reading" | "error">("idle");
  const lang = useLang();

  async function pick(file: File | undefined) {
    if (!file) return;
    setState("reading");
    try {
      onChange(await shrinkPhoto(file));
      setState("idle");
    } catch {
      onChange(null);
      setState("error");
    }
    // The same file can be picked again after it was removed.
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex items-center gap-3 rounded-control bg-surface-sunken px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--line)] max-sm:flex-wrap max-sm:gap-x-3 max-sm:gap-y-3 max-sm:p-3">
      <input
        ref={input}
        id="spot-photo"
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => void pick(e.target.files?.[0])}
        aria-describedby="spot-photo-help"
      />
      {photo ? (
        // A preview of the visitor's own file, kept in memory only.
        <img
          src={photo.dataUrl}
          alt={lang === "hi" ? "जगह की चुनी हुई फ़ोटो" : "The photo of the spot you picked"}
          data-testid="photo-preview"
          className="size-12 shrink-0 rounded-tile object-cover shadow-[0_0_0_1px_var(--line-strong)]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-tile bg-surface text-text-2 shadow-[var(--highlight),0_0_0_1px_var(--line)]"
        >
          {state === "reading" ? <Spinner /> : <Icon name="camera" size={20} />}
        </span>
      )}
      <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-60px)]">
        <p className="type-label">
          <T en="Photo of the spot, optional" hi="जगह की फ़ोटो, वैकल्पिक" />
        </p>
        <p
          id="spot-photo-help"
          className="type-caption mt-0.5 text-text-2"
          role={state === "error" ? "alert" : undefined}
        >
          {state === "error" ? (
            <T
              en="That file could not be read as a photo. Pick another, or send without one."
              hi="यह फ़ाइल फ़ोटो की तरह नहीं पढ़ी जा सकी। दूसरी चुनिए, या बिना फ़ोटो भेजिए।"
            />
          ) : (
            <T
              en="Shows the crew where to look. Every face is covered before it is saved."
              hi="क्रू को दिखाती है कि कहाँ देखना है। सेव होने से पहले हर चेहरा ढक दिया जाता है।"
            />
          )}
        </p>
      </div>
      {photo ? (
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={disabled}
          className="type-label inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-control px-3 text-text-2 shadow-[0_0_0_1px_var(--line)] transition-colors duration-150 hover:text-text disabled:opacity-40 max-sm:w-full sm:shadow-none"
        >
          <Icon name="close" size={16} />
          <T en="Remove" hi="हटाएँ" />
        </button>
      ) : (
        <label
          htmlFor="spot-photo"
          className={`type-label inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 max-sm:w-full rounded-control bg-surface px-3.5 text-text shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] transition-transform duration-150 active:scale-[0.97] ${
            disabled || state === "reading" ? "pointer-events-none opacity-40" : ""
          }`}
        >
          <Icon name="camera" size={16} />
          <T fixed en="Add photo" hi="फ़ोटो जोड़ें" />
        </label>
      )}
    </div>
  );
}
