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
          en="Every saved night with its stops. Only a caretaker's confirmation counts as a bed."
          hi="हर सहेजी गई रात और उसके स्टॉप। बिस्तर तभी गिना जाता है जब देखभालकर्ता पुष्टि करे।"
        />
      }
    >
      <History lens={{ kind: "officer" }} />
    </DashPage>
  );
}
