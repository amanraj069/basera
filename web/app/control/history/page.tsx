"use client";

import { DashPage } from "@/components/dash/DashPage";
import { History } from "@/components/dash/History";
import { T } from "@/components/T";

export default function OfficerHistory() {
  return (
    <DashPage
      title={<T en="Past nights" hi="पिछली रातें" />}
      sub={
        <T
          en="Every saved night with its stops. A person counts as sheltered once their crew drops them at the shelter."
          hi="हर सहेजी गई रात और उसके स्टॉप। कोई तभी आश्रय में गिना जाता है जब क्रू उसे आश्रय पहुँचा दे।"
        />
      }
    >
      <History lens={{ kind: "officer" }} />
    </DashPage>
  );
}
