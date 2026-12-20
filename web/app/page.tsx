import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CONTAINER } from "@/components/Page";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";

// The front door: the two ways to help rise out of the hero, then one night
// by the clock.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main data-snap>
        <Hero />
        {/* Wide screens: the night by the clock sits on a light brand band, so
            it stands apart from the page. Phones keep the page colour. */}
        <div className="mt-[calc(var(--space-section)*0.8)] max-sm:mt-[calc(var(--space-section)*1.25)] sm:px-3">
          <div className="mx-auto max-w-[1440px] sm:rounded-band sm:bg-brand-tint sm:py-[calc(var(--space-section)*0.6)]">
            <section id="how" aria-labelledby="how-title" className={`${CONTAINER} max-sm:pb-10`}>
              <span id="privacy" className="block" aria-hidden="true" />
              <HowItWorks />
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
