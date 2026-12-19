import { CONTAINER, SHELL } from "./Page";
import { SiteHeader } from "./SiteHeader";
import { TopBar } from "./TopBar";
import { Skeleton } from "./States";
import { ScreenHeadSkeleton } from "./field/Screen";
import { roleOf } from "./dash/role";

const BAR = "rounded-control";
const EDGE_L = "pl-[max(24px,calc((100vw-1200px)/2+24px))]";
const EDGE_R = "pr-[max(24px,calc((100vw-1200px)/2+24px))]";

// A title and a two line lead, the head most public pages open with.
function Head({ wide = false }: { wide?: boolean }) {
  return (
    <div className="min-w-0 flex-1">
      <Skeleton
        className={`h-10 max-sm:h-8 ${wide ? "w-[min(420px,80%)]" : "w-[min(300px,70%)]"} ${BAR}`}
      />
      <Skeleton className={`mt-4 h-5 w-[min(560px,100%)] ${BAR}`} />
      <Skeleton className={`mt-2 h-5 w-[min(380px,70%)] ${BAR}`} />
    </div>
  );
}

// The dark hero band, then the two cards under it.
function HomeShape() {
  return (
    <div className="px-3 pt-3">
      <div className="mx-auto flex min-h-[calc(100svh-90px)] max-w-[1440px] flex-col items-center justify-center gap-5 rounded-band border border-frame-line bg-frame px-6 max-sm:min-h-[420px]">
        <div
          className={`h-14 w-[min(620px,82%)] animate-pulse bg-on-frame/10 max-sm:h-10 ${BAR}`}
        />
        <div
          className={`h-14 w-[min(460px,64%)] animate-pulse bg-on-frame/10 max-sm:h-10 ${BAR}`}
        />
        <div className={`mt-3 h-5 w-[min(420px,70%)] animate-pulse bg-on-frame/10 ${BAR}`} />
        <div className="mt-4 flex gap-3">
          <div className="h-12 w-40 animate-pulse rounded-control bg-on-frame/15" />
          <div className="h-12 w-36 animate-pulse rounded-control bg-on-frame/10" />
        </div>
      </div>
    </div>
  );
}

// Picture on the left half, the list of roles on the right half.
function SignInShape() {
  return (
    <div className="grid min-h-[calc(100dvh-65px)] grid-cols-2 max-lg:grid-cols-1 max-lg:grid-rows-[auto_1fr] max-sm:min-h-[calc(100dvh-57px-60px)]">
      <div
        className={`flex flex-col justify-center gap-10 bg-brand-tint py-8 pr-12 ${EDGE_L} max-lg:px-6 max-lg:py-6`}
      >
        <Skeleton className="aspect-[3/2] w-full max-w-[600px] rounded-panel max-lg:mx-auto max-lg:h-[min(24dvh,200px)] max-lg:w-auto" />
        <div className="max-lg:hidden">
          <Skeleton className={`h-9 w-[min(420px,90%)] ${BAR}`} />
          <Skeleton className={`mt-3 h-9 w-[min(300px,60%)] ${BAR}`} />
        </div>
      </div>
      <div
        className={`flex flex-col justify-center bg-surface py-8 pl-16 ${EDGE_R} max-lg:px-6 max-sm:justify-start max-sm:px-4 max-sm:py-6`}
      >
        <div className="w-full max-w-[520px] max-lg:mx-auto">
          <Skeleton className={`h-10 w-[220px] max-sm:h-8 ${BAR}`} />
          <Skeleton className={`mt-3 h-5 w-[min(400px,100%)] ${BAR}`} />
          <div className="mt-8 flex flex-col border-y border-line">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex h-[72px] items-center gap-4 border-line [&+div]:border-t"
              >
                <Skeleton className="size-6 rounded-control" />
                <Skeleton className={`h-5 w-[40%] ${BAR}`} />
                <Skeleton className={`ml-auto h-4 w-[22%] max-sm:hidden ${BAR}`} />
              </div>
            ))}
          </div>
          <Skeleton className={`mt-6 h-4 w-[60%] ${BAR}`} />
        </div>
      </div>
    </div>
  );
}

// Head with the cold check on the right, then the shelter list and a side card.
function TonightShape() {
  return (
    <div className={`${CONTAINER} pt-10 max-sm:pt-5`}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <Head />
        <Skeleton className="h-[112px] w-[368px] rounded-panel max-lg:w-full" />
      </div>
      <div className="mt-7 grid grid-cols-[minmax(0,1fr)_368px] gap-6 max-lg:grid-cols-1">
        <Rows n={7} />
        <Skeleton className="h-[min(52dvh,440px)] w-full rounded-panel max-lg:h-[160px]" />
      </div>
    </div>
  );
}

// A panel of list rows.
function Rows({ n }: { n: number }) {
  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className="flex h-11 items-center border-b border-line px-5 max-sm:px-4">
        <Skeleton className={`h-4 w-48 ${BAR}`} />
      </div>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="flex min-h-[52px] items-center gap-4 border-b border-line px-5 last:border-b-0 max-sm:px-4"
        >
          <Skeleton className="size-7 rounded-full max-sm:hidden" />
          <Skeleton className={`h-4 w-1/2 ${BAR}`} />
          <Skeleton className={`ml-auto h-7 w-12 ${BAR}`} />
        </div>
      ))}
    </div>
  );
}

// Head, then the map on the left and the form on the right.
function ReportShape() {
  return (
    <div className={`${CONTAINER} pt-10 max-sm:pt-5`}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <Head />
        <Skeleton className="h-9 w-28 rounded-control" />
      </div>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_380px] gap-5 max-lg:grid-cols-1">
        <Skeleton className="h-[min(58dvh,500px)] w-full rounded-panel max-sm:h-[240px]" />
        <div className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-5">
          <Skeleton className={`h-4 w-32 ${BAR}`} />
          <Skeleton className="h-12 w-full rounded-control" />
          <Skeleton className={`mt-2 h-4 w-40 ${BAR}`} />
          <Skeleton className="h-24 w-full rounded-control" />
          <Skeleton className="mt-auto h-12 w-full rounded-control" />
        </div>
      </div>
    </div>
  );
}

// Head and buttons, shelter asks on the left, leaderboard and points on the right.
function BlanketsShape() {
  return (
    <div
      className={`${CONTAINER} grid grid-cols-[minmax(0,1fr)_380px] items-start gap-x-8 gap-y-6 pt-8 max-lg:grid-cols-1 max-sm:gap-y-4 max-sm:pt-5`}
    >
      <div className="flex min-w-0 flex-col gap-6 max-sm:gap-4">
        <div>
          <Head />
          <div className="mt-5 flex gap-3">
            <Skeleton className="h-12 w-44 rounded-control max-sm:flex-1" />
            <Skeleton className="h-12 w-40 rounded-control max-sm:flex-1" />
          </div>
        </div>
        <Skeleton className="h-[390px] w-full rounded-panel max-lg:order-last max-sm:h-[320px]" />
      </div>
      <div className="flex min-w-0 flex-col gap-6 max-sm:gap-4">
        <Skeleton className="h-[252px] w-full rounded-panel" />
        <Skeleton className="h-[260px] w-full rounded-panel max-lg:hidden" />
      </div>
    </div>
  );
}

// The picture and pitch on the left, the three step form on the right.
function GiveShape() {
  return (
    <div
      className={`${CONTAINER} grid grid-cols-[minmax(0,1fr)_minmax(0,520px)] gap-12 py-8 max-lg:grid-cols-1 max-lg:gap-6 max-sm:py-5`}
    >
      <div className="flex flex-col">
        <Skeleton className={`h-4 w-28 ${BAR}`} />
        <Skeleton className={`mt-3 h-10 w-[min(360px,80%)] max-sm:h-8 ${BAR}`} />
        <Skeleton className={`mt-4 h-5 w-[min(440px,100%)] ${BAR}`} />
        <Skeleton className="mx-auto mt-10 aspect-[4/3] w-full max-w-[440px] rounded-panel max-lg:hidden" />
      </div>
      <div className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-6 max-sm:p-4">
        <Skeleton className={`h-4 w-40 ${BAR}`} />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-[120px] rounded-tile" />
          <Skeleton className="h-[120px] rounded-tile" />
        </div>
        <Skeleton className={`h-4 w-32 ${BAR}`} />
        <Skeleton className="h-12 w-full rounded-control" />
        <Skeleton className={`h-4 w-44 ${BAR}`} />
        <Skeleton className="h-[132px] w-full rounded-tile" />
        <Skeleton className="h-12 w-full rounded-control" />
      </div>
    </div>
  );
}

// Words on the left, the picture card on the right.
function AboutShape() {
  return (
    <div
      className={`${CONTAINER} grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-center gap-x-16 gap-y-8 pt-10 max-lg:grid-cols-1 max-sm:pt-5`}
    >
      <div className="min-w-0">
        <Head wide />
        <Skeleton className={`mt-2 h-5 w-[min(460px,85%)] ${BAR}`} />
        <div className="mt-8 border-t border-line pt-6">
          <Skeleton className={`h-6 w-48 ${BAR}`} />
          <Skeleton className={`mt-3 h-4 w-full max-w-[520px] ${BAR}`} />
          <Skeleton className={`mt-2 h-4 w-[80%] max-w-[420px] ${BAR}`} />
        </div>
      </div>
      <Skeleton className="aspect-[16/12] w-full rounded-panel" />
    </div>
  );
}

// Each public page has its own outline, picked by the address being opened.
function shapeFor(path: string) {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/") return <HomeShape />;
  if (p === "/signin") return <SignInShape />;
  if (p === "/tonight") return <TonightShape />;
  if (p === "/report") return <ReportShape />;
  if (p === "/blankets") return <BlanketsShape />;
  if (p === "/blankets/give") return <GiveShape />;
  if (p === "/about") return <AboutShape />;
  return (
    <div className={`${CONTAINER} pt-10 max-sm:pt-5`}>
      <Head wide />
      <Skeleton className="mt-8 h-[min(52dvh,440px)] w-full rounded-panel max-sm:mt-5" />
    </div>
  );
}

// Shown the moment a public page is opened, until the page itself is ready.
// It draws the outline of the page named by path, never a generic one.
export function PublicSkeleton({ path = "" }: { path?: string }) {
  return (
    <>
      <SiteHeader />
      <main aria-busy="true" data-testid="page-loading" data-shape={path || "other"}>
        {shapeFor(path)}
      </main>
    </>
  );
}

// The same for the working screens: control room, crew, shelter, volunteer, replay.
// A team screen shows its side menu at once. The click overlay passes the page
// being opened and sits above the body, so it makes its own room for the menu.
export function ScreenSkeleton({ path, overlay = false }: { path?: string; overlay?: boolean }) {
  const team = path ? roleOf(path) !== null : false;
  const list = path ? /\/(history|shelters|blankets)\/?$/.test(path) : false;
  return (
    <div className={overlay && team ? "lg:pl-[272px]" : ""}>
      <TopBar path={path} />
      <main
        aria-busy="true"
        data-testid="page-loading"
        className={`${SHELL} flex flex-col gap-6 pt-6 ${team ? "lg:max-w-[1152px]" : ""}`}
      >
        {list ? (
          <>
            <div>
              <Skeleton className="h-9 w-[240px] rounded-control" />
              <Skeleton className="mt-3 h-4 w-[min(460px,90%)] rounded-control" />
            </div>
            <Skeleton className="h-[84px] w-full rounded-panel" />
            <Skeleton className="h-14 w-full rounded-panel" />
            <Skeleton className="h-[132px] w-full rounded-panel" />
            <Skeleton className="h-[132px] w-full rounded-panel" />
          </>
        ) : (
          <>
            <ScreenHeadSkeleton />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <Skeleton className="h-[min(56dvh,460px)] w-full rounded-panel" />
              <Skeleton className="h-[min(56dvh,460px)] w-full rounded-panel max-lg:h-[160px]" />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
