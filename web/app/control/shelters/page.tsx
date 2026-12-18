"use client";

import { DashPage } from "@/components/dash/DashPage";
import { Shelters } from "@/components/dash/Shelters";
import { T } from "@/components/T";

export default function TeamShelters() {
  return (
    <DashPage
      title={<T en="Shelters tonight" hi="आज रात के रैन बसेरे" />}
      sub={
        <T
          en="Every night shelter from the shelter board, with the free beds each caretaker set tonight."
          hi="रैन बसेरा बोर्ड का हर रैन बसेरा, और आज रात हर देखभालकर्ता के दर्ज किए खाली बिस्तर।"
        />
      }
    >
      <Shelters />
    </DashPage>
  );
}
