import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { T } from "@/components/T";
import { Arrow } from "@/components/Arrow";
import { Reveal } from "@/components/Reveal";
import { buttonClass } from "@/components/Buttons";
import { CONTAINER } from "@/components/Page";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ColdNight } from "@/components/home/ColdNight";
import { WarmGift } from "@/components/home/WarmGift";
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
          className="mt-[var(--space-section)] snap-start scroll-mt-4"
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
          <div className="mx-auto mt-10 max-w-[1440px]">
            <ServiceMarquee />
          </div>
        </section>

        <section
          aria-labelledby="closing-title"
          className={`${CONTAINER} mt-[var(--space-section)] grid snap-start grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-16 max-md:grid-cols-1 max-md:gap-8`}
        >
          <Reveal>
            <ColdNight className="mx-auto block h-auto w-full max-w-[460px]" />
          </Reveal>
          <Reveal className="flex flex-col items-start">
            <h2 id="closing-title" className="type-h2 max-w-[14em]">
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

        <section
          aria-labelledby="gift-title"
          className={`${CONTAINER} mt-[var(--space-section)] grid snap-start grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-16 max-md:grid-cols-1 max-md:gap-8`}
        >
          <Reveal className="flex flex-col items-start max-md:order-2">
            <p className="type-label text-text-3">
              <T en="Blanket Run" hi="कंबल दौड़" />
            </p>
            <h2 id="gift-title" className="type-h2 mt-2 max-w-[14em]">
              <T en="A spare blanket or jacket at home?" hi="घर में कोई फ़ालतू कंबल या जैकेट है?" />
            </h2>
            <p className="type-lead mt-4 max-w-[30em] text-text-2">
              <T
                en="Leave it at a collection point. A volunteer carries it to the shelter that asked for it tonight, and you can see where it ends up."
                hi="इसे किसी संग्रह केंद्र पर छोड़ दीजिए। एक स्वयंसेवक इसे उस रैन बसेरे तक पहुँचाता है जिसने आज रात माँगा है, और आप देख सकते हैं यह कहाँ पहुँचा।"
              />
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 max-sm:w-full max-sm:flex-col max-sm:items-stretch">
              <Link href="/blankets/give" className={buttonClass("primary", "lg")}>
                <T fixed en="Give a blanket" hi="कंबल दीजिए" />
                <Arrow />
              </Link>
              <Link
                href="/blankets"
                className="group type-label inline-flex items-center gap-1.5 text-brand hover:text-brand-hover max-sm:justify-center"
              >
                <T fixed en="See what shelters need" hi="देखें रैन बसेरों को क्या चाहिए" />
                <Arrow />
              </Link>
            </div>
          </Reveal>
          <Reveal>
            <WarmGift className="mx-auto block h-auto w-full max-w-[460px]" />
          </Reveal>
        </section>

        <section
          id="how"
          aria-labelledby="how-title"
          className={`${CONTAINER} mt-[var(--space-section)]`}
        >
          <span id="privacy" className="block" aria-hidden="true" />
          <HowItWorks />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
