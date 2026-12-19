"use client";

import useSWR from "swr";
import { DashPage } from "@/components/dash/DashPage";
import { History } from "@/components/dash/History";
import { ErrorState, Skeleton } from "@/components/States";
import { T } from "@/components/T";
import type { ShelterMe } from "@/lib/night";
import { getAuthed } from "@/lib/session";

export default function ShelterHistory() {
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
      <Mine />
    </DashPage>
  );
}

// Rendered inside the page, so it only loads once the caretaker is signed in.
function Mine() {
  const { data, error, mutate } = useSWR<ShelterMe>("/shelter/me", getAuthed);
  const code = data?.shelter?.code;
  if (error && !data)
    return (
      <ErrorState
        action={
          <button type="button" onClick={() => void mutate()} className="type-label text-brand">
            <T en="Try again" hi="फिर कोशिश करें" />
          </button>
        }
      >
        <T en="Your shelter could not be loaded." hi="आपका रैन बसेरा लोड नहीं हो सका।" />
      </ErrorState>
    );
  if (!data) return <Skeleton className="h-[84px] w-full rounded-panel" />;
  if (!code)
    return (
      <ErrorState>
        <T en="No shelter is linked to this account." hi="इस खाते से कोई रैन बसेरा जुड़ा नहीं है।" />
      </ErrorState>
    );
  return <History lens={{ kind: "caretaker", code }} />;
}
