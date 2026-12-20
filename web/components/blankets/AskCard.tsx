"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { getAuthed, postAuthed } from "@/lib/session";
import { ITEM_NAME, MAX_ASK, type AskView, type Item } from "@/lib/blankets";
import { T, W } from "@/components/T";
import { Button, Spinner } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { Count, ItemGlyph } from "./Parts";

// The caretaker's ask: how many blankets and jackets this shelter needs
// tonight. Volunteers never bring more than this.
export function AskCard() {
  const { data, error, mutate } = useSWR<AskView>("/blankets/ask", getAuthed, {
    refreshInterval: 5000,
  });
  const [draft, setDraft] = useState<Partial<Record<Item, number>>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<"saved" | "moved" | "failed" | null>(null);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(id);
  }, [note]);

  // One save for both items: every changed count is sent, one after the other.
  const changes = (data?.asks ?? []).flatMap((a) => {
    const asked = draft[a.item];
    return asked !== undefined && asked !== a.asked ? [{ item: a.item, asked }] : [];
  });
  async function save() {
    setBusy(true);
    setNote(null);
    try {
      let moved = 0;
      let out: AskView | undefined;
      for (const c of changes) {
        out = await postAuthed<AskView>("/blankets/ask", c);
        moved += out.moved ?? 0;
      }
      if (out) await mutate(out, { revalidate: false });
      setDraft({});
      setNote(moved > 0 ? "moved" : "saved");
    } catch {
      // A count that did save shows as saved on the next refresh.
      void mutate();
      setNote("failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="flex flex-col gap-5 border-t border-line p-5"
      aria-labelledby="ask-label"
      data-testid="ask-card"
    >
      <div>
        <h2 id="ask-label" className="type-label text-text-2">
          <T en="Blankets and jackets needed tonight" hi="आज रात कितने कंबल और जैकेट चाहिए" />
        </h2>
        <p className="type-caption mt-1 text-text-3">
          <T
            en="Volunteers bring up to this many and never more."
            hi="स्वयंसेवक इतने तक ही लाते हैं, इससे ज़्यादा कभी नहीं।"
          />
        </p>
      </div>
      {error && !data ? (
        <p role="alert" className="type-body-sm text-text-2">
          <T
            en="The ask did not load. Basera tries again every 5 seconds."
            hi="माँग लोड नहीं हुई। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
          />
        </p>
      ) : !data ? (
        <div className="skeleton h-[120px] rounded-control" aria-hidden="true" />
      ) : (
        data.asks.map((a) => {
          const value = draft[a.item] ?? a.asked;
          return (
            <div
              key={a.item}
              className="flex flex-col gap-3 rounded-tile border border-line bg-surface-sunken p-4"
              data-testid={`ask-${a.item}`}
            >
              <div className="flex items-center gap-3">
                <ItemGlyph item={a.item} />
                <span className="type-body-sm min-w-0 flex-1 font-[500]">
                  <W w={ITEM_NAME[a.item]} />
                </span>
                <Count
                  value={value}
                  min={0}
                  max={MAX_ASK}
                  step={5}
                  onChange={(n) => setDraft((d) => ({ ...d, [a.item]: n }))}
                  disabled={busy}
                  label={ITEM_NAME[a.item]}
                />
              </div>
              <p className="type-caption text-text-3">
                <T
                  en={
                    <>
                      <span className="text-text tabular-nums">{a.received}</span> received,{" "}
                      <span className="text-text tabular-nums">{a.onTheWay}</span> on the way
                    </>
                  }
                  hi={
                    <>
                      <span className="text-text tabular-nums">{a.received}</span> मिले,{" "}
                      <span className="text-text tabular-nums">{a.onTheWay}</span> रास्ते में
                    </>
                  }
                />
                <DataTag
                  tag="LIVE"
                  source={{
                    en: "Counted from bundles delivered to this shelter tonight",
                    hi: "आज रात इस रैन बसेरे पर पहुँचे बंडलों से गिना गया",
                  }}
                />
              </p>
            </div>
          );
        })
      )}
      {data && (
        <Button
          className="w-full"
          disabled={busy || changes.length === 0}
          onClick={() => void save()}
          data-testid="ask-save"
        >
          {busy && <Spinner />}
          <T fixed en="Save" hi="सेव करें" />
        </Button>
      )}
      {note && (
        <p role="status" className="type-caption row-in text-text-2">
          {note === "moved" ? (
            <T
              en="Saved. A bundle that was on the way has been sent to another shelter."
              hi="सेव हुआ। जो बंडल रास्ते में था, वह दूसरे रैन बसेरे भेज दिया गया।"
            />
          ) : note === "saved" ? (
            <T en="Saved. Volunteers see this now." hi="सेव हुआ। स्वयंसेवक अब इसे देख रहे हैं।" />
          ) : (
            <T
              en="That did not save. Check your connection and try again."
              hi="यह सेव नहीं हुआ। अपना कनेक्शन जाँचें और फिर कोशिश करें।"
            />
          )}
        </p>
      )}
    </section>
  );
}
