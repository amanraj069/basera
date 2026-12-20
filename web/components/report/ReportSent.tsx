import type { ReactNode } from "react";
import { PrimaryLink, SecondaryButton } from "@/components/Buttons";
import { T } from "@/components/T";
import { Vignette } from "@/components/home/Vignettes";

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="type-body-sm flex justify-between gap-4 border-b border-line px-3.5 py-2.5 last:border-b-0">
      <span className="text-text-2">{label}</span>
      <span className="text-right text-text">{children}</span>
    </div>
  );
}

// Shown in place of the form once the report is in. It repeats only the
// count and the rounded spot, never the exact pin, the note or the photo.
export function ReportSent({
  people,
  rounded,
  photo = "none",
  onAnother,
}: {
  people: number;
  rounded: string;
  photo?: "none" | "kept" | "dropped";
  onAnother: () => void;
}) {
  return (
    <section
      data-testid="report-sent"
      aria-live="polite"
      tabIndex={-1}
      className="card grid h-full min-h-[428px] place-items-center p-6 max-sm:min-h-0 max-sm:p-4"
    >
      <div className="flex w-full max-w-[420px] flex-col items-center text-center">
        <div className="aspect-[16/9] w-full max-w-[288px] overflow-hidden rounded-panel bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)]">
          <Vignette id="plan" />
        </div>
        <h2 className="type-title mt-5">
          <T en="Sent." hi="भेज दिया।" />
        </h2>
        <p className="type-body-sm mt-1.5 text-text-2">
          <T
            en="Tonight's crew sees it once the night plan is approved."
            hi="रात की योजना मंज़ूर होते ही आज की क्रू इसे देखेगी।"
          />
        </p>
        <div className="mt-5 w-full rounded-control bg-surface-sunken text-left shadow-[inset_0_0_0_1px_var(--line)]">
          <Row label={<T en="People" hi="लोग" />}>
            <span className="tabular-nums">{people}</span>
          </Row>
          <Row label={<T en="Shown to the public as" hi="सबको ऐसे दिखेगा" />}>
            <span className="font-mono tabular-nums">{rounded}</span>
          </Row>
          {photo !== "none" && (
            <Row label={<T en="Photo of the spot" hi="जगह की फ़ोटो" />}>
              {photo === "kept" ? (
                <T en="saved with faces covered" hi="चेहरे ढककर सेव हुई" />
              ) : (
                <T en="not saved, the face check was down" hi="सेव नहीं हुई, चेहरों की जाँच बंद थी" />
              )}
            </Row>
          )}
          <Row label={<T en="Deletes itself" hi="अपने आप मिटेगी" />}>
            <T en="in 48 hours" hi="48 घंटे में" />
          </Row>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <PrimaryLink href="/tonight">
            <T en="Back to tonight" hi="आज रात पर वापस" />
          </PrimaryLink>
          <SecondaryButton type="button" onClick={onAnother}>
            <T en="Report another" hi="एक और सूचना" />
          </SecondaryButton>
        </div>
      </div>
    </section>
  );
}
