import Link from "next/link";
import { buttonClass } from "@/components/Buttons";
import { CONTAINER } from "@/components/Page";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";

// Shown for an address that does not exist.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className={`${CONTAINER} flex min-h-[60vh] flex-col items-start justify-center py-16`}>
        <h1 className="type-h2 max-w-[18em]">
          <T en="We could not find that page" hi="यह पेज नहीं मिला" />
        </h1>
        <p className="type-lead mt-3 max-w-[32em] text-text-2">
          <T
            en="The link may be old or mistyped. The home page and tonight's free beds are one tap away."
            hi="लिंक पुराना या गलत लिखा हो सकता है। होम पेज और आज रात के खाली बिस्तर बस एक टैप दूर हैं।"
          />
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={buttonClass("primary", "lg")}>
            <T en="Home page" hi="होम पेज" />
          </Link>
          <Link href="/tonight" className={buttonClass("secondary", "lg")}>
            <T en="Free beds tonight" hi="आज रात के खाली बिस्तर" />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
