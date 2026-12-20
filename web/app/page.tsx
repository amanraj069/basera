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
        <section
          id="how"
          aria-labelledby="how-title"
          className={`${CONTAINER} mt-[calc(var(--space-section)*0.8)] max-sm:mt-[calc(var(--space-section)*1.25)] max-sm:pb-10`}
        >
          <span id="privacy" className="block" aria-hidden="true" />
          <HowItWorks />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
