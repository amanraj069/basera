"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClass } from "@/components/Buttons";
import { CONTAINER } from "@/components/Page";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { reportError } from "@/lib/report";

// Shown when a screen fails while it draws. Calm words, no error text, and a
// way forward.
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => reportError("screen", error), [error]);
  return (
    <>
      <SiteHeader />
      <main className={`${CONTAINER} flex min-h-[60vh] flex-col items-start justify-center py-16`}>
        <h1 className="type-h2 max-w-[18em]">
          <T en="This screen did not load" hi="यह स्क्रीन नहीं खुली" />
        </h1>
        <p className="type-lead mt-3 max-w-[32em] text-text-2">
          <T
            en="Nothing you did caused this. Try again, or go back to the home page. If someone needs help tonight, call 112."
            hi="इसमें आपकी कोई गलती नहीं है। फिर कोशिश करें, या होम पेज पर लौटें। अगर आज रात किसी को मदद चाहिए, तो 112 पर कॉल करें।"
          />
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className={buttonClass("primary", "lg")}>
            <T en="Try again" hi="फिर कोशिश करें" />
          </button>
          <Link href="/" className={buttonClass("secondary", "lg")}>
            <T en="Home page" hi="होम पेज" />
          </Link>
        </div>
      </main>
    </>
  );
}
