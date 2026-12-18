"use client";

import { AskCard } from "@/components/blankets/AskCard";
import { DashPage } from "@/components/dash/DashPage";
import { T } from "@/components/T";

export default function ShelterBlankets() {
  return (
    <DashPage
      title={<T en="Blankets and jackets" hi="कंबल और जैकेट" />}
      sub={
        <T
          en="Ask for what your shelter needs tonight. Volunteers carry bundles to you, and you never receive more than you asked for."
          hi="आज रात आपके रैन बसेरे को जो चाहिए, वह माँगिए। स्वयंसेवक बंडल आप तक लाते हैं, और आपको माँग से ज़्यादा कभी नहीं मिलता।"
        />
      }
    >
      <AskCard />
    </DashPage>
  );
}
