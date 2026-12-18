import { CONTAINER, SHELL } from "./Page";
import { SiteHeader } from "./SiteHeader";
import { TopBar } from "./TopBar";
import { Skeleton } from "./States";
import { ScreenHeadSkeleton } from "./field/Screen";

// Shown the moment a public page is opened, until the page itself is ready.
export function PublicSkeleton() {
  return (
    <>
      <SiteHeader />
      <main aria-busy="true" data-testid="page-loading">
        <div className={`${CONTAINER} pt-10 max-sm:pt-5`}>
          <Skeleton className="h-10 w-[min(420px,80%)] rounded-control max-sm:h-8" />
          <Skeleton className="mt-4 h-5 w-[min(560px,100%)] rounded-control" />
          <Skeleton className="mt-2 h-5 w-[min(380px,70%)] rounded-control" />
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)_380px] gap-5 max-lg:grid-cols-1 max-sm:mt-5">
            <Skeleton className="h-[min(52dvh,440px)] w-full rounded-panel" />
            <Skeleton className="h-[min(52dvh,440px)] w-full rounded-panel max-lg:h-[180px]" />
          </div>
        </div>
      </main>
    </>
  );
}

// The same for the working screens: control room, crew, shelter, volunteer, replay.
export function ScreenSkeleton() {
  return (
    <>
      <TopBar />
      <main
        aria-busy="true"
        data-testid="page-loading"
        className={`${SHELL} flex flex-col gap-6 pt-6`}
      >
        <ScreenHeadSkeleton />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Skeleton className="h-[min(56dvh,460px)] w-full rounded-panel" />
          <Skeleton className="h-[min(56dvh,460px)] w-full rounded-panel max-lg:h-[160px]" />
        </div>
      </main>
    </>
  );
}
