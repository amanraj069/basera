"use client";

import { usePathname } from "next/navigation";
import { SkeletonFor } from "./PageSkeleton";

// The outline every loading.tsx draws. A loading file can wrap more than its
// own page: the root one wraps every page, and /control wraps /control/history.
// So the outline comes from the address of the page being drawn, which is the
// address in the bar, and never from the file it sits in.
export function RouteSkeleton() {
  return <SkeletonFor path={usePathname() ?? ""} />;
}
