"use client";

import { DashPage } from "@/components/dash/DashPage";
import { History } from "@/components/dash/History";
import { Skeleton } from "@/components/States";
import { T } from "@/components/T";
import { useSession } from "@/lib/session";

export default function CrewHistory() {
  const { session, ready } = useSession();
  // A crew account is a seeded id like crew1, and its number is its van.
  const van = Number(session?.user.match(/\d+$/)?.[0] ?? 1);
  return (
    <DashPage
      title={<T en="Past runs" hi="पिछले रन" />}
      sub={
        <T
          en={<>The stops van {van} drove on each saved night, and how each one ended.</>}
          hi={<>हर सहेजी गई रात में वैन {van} के स्टॉप, और हर स्टॉप का नतीजा।</>}
        />
      }
    >
      {ready ? (
        <History lens={{ kind: "crew", van }} />
      ) : (
        <Skeleton className="h-[84px] w-full rounded-panel" />
      )}
    </DashPage>
  );
}
