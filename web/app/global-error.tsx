"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report";
import "./globals.css";

// The last safety net, for a failure in the page frame itself. It stands on
// its own, so it uses plain markup and both languages at once.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => reportError("frame", error), [error]);
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text">
        <main className="mx-auto flex min-h-screen max-w-[640px] flex-col items-start justify-center px-6">
          <h1 className="type-h2">Basera did not load. बसेरा नहीं खुला।</h1>
          <p className="type-lead mt-3 text-text-2">
            Nothing you did caused this. Try again. If someone needs help tonight, call 112.
            <br />
            इसमें आपकी कोई गलती नहीं है। फिर कोशिश करें। अगर किसी को मदद चाहिए, तो 112 पर कॉल करें।
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-8 h-12 rounded-control bg-text px-6 text-bg"
          >
            Try again, फिर कोशिश करें
          </button>
        </main>
      </body>
    </html>
  );
}
