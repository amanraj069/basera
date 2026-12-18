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
import { ServicesGrid } from "@/components/home/Services";

const REPO = "https://github.com/amanraj069/basera/blob/main/infra/lib/night-definition.ts";

// The front door: the product running, one night by the clock, what it runs
// on, and one way in. Every section sits one gap apart.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <section
          id="how"
          aria-labelledby="how-title"
          className={`${CONTAINER} mt-[var(--space-section)] scroll-mt-24`}
        >
          <span id="privacy" className="block scroll-mt-24" aria-hidden="true" />
          <Reveal>
            <SectionHead
              align="center"
              id="how-title"
              eyebrow={<T en="One night" hi="एक रात" />}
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
          id="aws"
          aria-labelledby="aws-title"
          className={`${CONTAINER} mt-[var(--space-section)] scroll-mt-24`}
        >
          <Reveal>
            <SectionHead
              id="aws-title"
              eyebrow={<T en="Under the hood" hi="अंदर क्या चलता है" />}
              title={
                <T en="One night is one Step Functions run." hi="हर रात एक ही वर्कफ़्लो में चलती है।" />
              }
              lead={
                <T
                  en="Code plans, Step Functions waits, people confirm. Every wait has a timeout and every timeout has a next step."
                  hi="कोड योजना बनाता है, वर्कफ़्लो इंतज़ार करता है, लोग पुष्टि करते हैं। हर इंतज़ार की समय सीमा है और हर समय सीमा के बाद अगला कदम।"
                />
              }
            />
          </Reveal>
          <div className="mt-12">
            <ServicesGrid />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="font-mono text-[12px] leading-4 text-text-3">
              ap-south-1 · AWS CDK · cdk-nag clean · steps run as Step Functions activities
            </p>
            <a
              href={REPO}
              className="group type-label inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover"
            >
              <T fixed en="Read the state machine" hi="स्टेट मशीन पढ़ें" />
              <Arrow />
            </a>
          </div>
        </section>

        <section
          aria-labelledby="closing-title"
          className={`${CONTAINER} mt-[var(--space-section)] flex flex-col items-center pt-6 text-center`}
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
