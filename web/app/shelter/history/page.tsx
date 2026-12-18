"use client";

import useSWR from "swr";
import { DashPage } from "@/components/dash/DashPage";
import { History } from "@/components/dash/History";
import { ErrorState, Skeleton } from "@/components/States";
import { T } from "@/components/T";
import type { ShelterMe } from "@/lib/night";
import { getAuthed } from "@/lib/session";

export default function ShelterHistory() {
  const { data, error } = useSWR<ShelterMe>("/shelter/me", getAuthed);
  const code = data?.shelter?.code;
  return (
    <DashPage
      title={<T en="Past nights" hi="पिछली रातें" />}
      sub={
        <T
          en="The people vans brought to your shelter on each saved night, and the beds you confirmed."
          hi="हर सहेजी गई रात में वैन आपके रैन बसेरे तक जिन लोगों को लाईं, और जिन बिस्तरों की आपने पुष्टि की।"
        />
      }
    >
      {error && !data ? (
        <ErrorState>
          <T
            en="Your shelter could not be loaded. Sign in again as a caretaker."
            hi="आपका रैन बसेरा लोड नहीं हो सका। देखभालकर्ता के रूप में फिर साइन इन करें।"
          />
        </ErrorState>
      ) : !data ? (
        <Skeleton className="h-[84px] w-full rounded-panel" />
      ) : code ? (
        <History lens={{ kind: "caretaker", code }} />
      ) : (
        <ErrorState>
          <T en="No shelter is linked to this account." hi="इस खाते से कोई रैन बसेरा जुड़ा नहीं है।" />
        </ErrorState>
      )}
    </DashPage>
  );
}
