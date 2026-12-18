import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { Reveal } from "@/components/Reveal";
import { buttonClass } from "@/components/Buttons";
import { CONTAINER, SectionHead } from "@/components/Page";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ServiceMarquee } from "@/components/home/Services";

const REPO = "https://github.com/amanraj069/basera/blob/main/infra/lib/night-definition.ts";

// The front door: the product running, one night by the clock, what it runs
// on, and one way in. Every section sits one gap apart.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main data-snap>
        <Hero />
        <section
          id="aws"
          aria-labelledby="aws-title"
          className="mt-20 snap-start scroll-mt-24 max-sm:mt-14"
        >
          <Reveal
            className={`${CONTAINER} flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center`}
          >
            <h2 id="aws-title" className="type-body-sm text-text-3">
              <T
                en="One night is one Step Functions run, on AWS in ap-south-1"
                hi="हर रात एक Step Functions रन है, AWS पर ap-south-1 में"
              />
            </h2>
            <a
              href={REPO}
              className="group type-label inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover"
            >
              <T fixed en="Read the state machine" hi="स्टेट मशीन पढ़ें" />
              <Arrow />
            </a>
          </Reveal>
          <div className="mx-auto mt-6 max-w-[1440px]">
            <ServiceMarquee />
          </div>
        </section>

        <section
          id="how"
          aria-labelledby="how-title"
          className={`${CONTAINER} mt-[var(--space-section)] snap-start scroll-mt-24`}
        >
          <span id="privacy" className="block scroll-mt-24" aria-hidden="true" />
          <Reveal>
            <SectionHead
              align="center"
              id="how-title"
              title={<T en="One night, by the clock." hi="एक रात, घड़ी के साथ।" />}
              lead={
                <T
                  en="Five moments from a simulated night, from the first pin to the morning count."
                  hi="एक सिम्युलेटेड रात के पाँच पल, पहली पिन से सुबह की गिनती तक।"
                />
              }
            />
          </Reveal>
          <div className="mt-12">
            <HowItWorks />
          </div>
        </section>

        <section
          aria-labelledby="closing-title"
          className={`${CONTAINER} mt-[var(--space-section)] flex snap-start flex-col items-center pt-6 text-center`}
        >
          <Reveal className="flex flex-col items-center">
            <h2 id="closing-title" className="type-h2 max-w-[16em]">
              <T en="Seen someone sleeping outside tonight?" hi="आज रात किसी को बाहर सोते देखा?" />
            </h2>
            <p className="type-lead mt-4 max-w-[30em] text-text-2">
              <T
                en="Share the spot and how many people. If someone looks unwell, call 112 first."
                hi="जगह और लोगों की गिनती बताइए। अगर कोई बीमार लगे, तो पहले 112 पर कॉल करें।"
              />
            </p>
            <Link href="/report" className={`${buttonClass("primary", "lg")} mt-8`}>
              <T fixed en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
              <Arrow />
            </Link>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
