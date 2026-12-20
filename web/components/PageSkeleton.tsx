import type { ReactNode } from "react";
import { CONTAINER, SHELL } from "./Page";
import { SiteHeader } from "./SiteHeader";
import { TopBar } from "./TopBar";
import { Skeleton } from "./States";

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

// A bar on the night frame, for the hero outline.
const ON_FRAME = `animate-pulse motion-reduce:animate-none bg-on-frame/10 ${BAR}`;

// One of the two help cards: the drawing well, a two line title, the body and the buttons.
function HelpCardShape() {
  return (
    <div className="flex flex-col rounded-window bg-surface p-3 shadow-[var(--highlight),0_32px_64px_-36px_rgba(4,8,11,0.5)] max-sm:p-2">
      <Skeleton className="h-[clamp(220px,34svh,300px)] w-full rounded-[calc(var(--radius-window)-10px)] max-sm:h-[172px]" />
      <div className="flex flex-1 flex-col px-6 pt-6 pb-5 max-lg:px-4 max-sm:px-3.5 max-sm:pt-5 max-sm:pb-3.5">
        <Skeleton className={`h-8 w-[min(320px,85%)] max-lg:h-7 max-sm:h-5 ${BAR}`} />
        <Skeleton className={`mt-2 h-8 w-[min(220px,55%)] max-lg:h-7 max-sm:h-5 ${BAR}`} />
        <Skeleton className={`mt-4 h-4 w-[min(440px,100%)] max-sm:mt-3 max-sm:h-3.5 ${BAR}`} />
        <Skeleton className={`mt-2 h-4 w-[min(320px,75%)] max-sm:h-3.5 ${BAR}`} />
        <div className="mt-auto flex items-center justify-between gap-4 pt-7 max-sm:flex-col max-sm:items-stretch max-sm:pt-5">
          <Skeleton className="h-12 w-[184px] rounded-control max-sm:h-11 max-sm:w-full" />
          <Skeleton className="h-11 w-[120px] rounded-control max-sm:hidden" />
        </div>
      </div>
    </div>
  );
}

// The same shape as the home page: the night frame with a centred headline,
// lead and buttons, the two help cards rising out of it, then the start of
// the light band that holds one night by the clock.
function HomeShape() {
  return (
    <>
      <div className="px-3 pt-3">
        <div className="mx-auto max-w-[1440px] overflow-hidden rounded-band border border-frame-line bg-frame">
          <div className="mx-auto flex min-h-[calc(100svh+44px)] max-w-[1000px] flex-col items-center justify-center px-6 pt-10 pb-[216px] max-sm:min-h-0 max-sm:pt-12 max-sm:pb-[196px]">
            {/* Sized in em of the real headline, so the bars match its two lines. */}
            <div className="flex w-full flex-col items-center gap-[0.22em] py-[0.1em] text-[clamp(40px,min(6vw,8.4svh),80px)]">
              <div className={`h-[0.84em] w-[7em] max-w-full ${ON_FRAME}`} />
              <div className={`h-[0.84em] w-[6.2em] max-w-full ${ON_FRAME}`} />
              <div className={`h-[0.84em] w-[4.6em] max-w-full ${ON_FRAME}`} />
            </div>
            <div className="mt-[clamp(16px,2.6svh,28px)] flex w-full flex-col items-center gap-2.5 max-sm:mt-5">
              <div className={`h-[18px] w-[min(620px,100%)] max-sm:h-3.5 ${ON_FRAME}`} />
              <div className={`h-[18px] w-[min(560px,92%)] max-sm:h-3.5 ${ON_FRAME}`} />
              <div className={`h-[18px] w-[min(300px,60%)] max-sm:h-3.5 ${ON_FRAME}`} />
            </div>
            <div className="mt-[clamp(20px,3.6svh,36px)] flex justify-center gap-3 max-sm:mt-8">
              <div className="h-12 w-[188px] animate-pulse rounded-control bg-on-frame/20 motion-reduce:animate-none max-sm:h-11" />
              <div className="h-12 w-[92px] animate-pulse rounded-control bg-on-frame/10 motion-reduce:animate-none max-sm:hidden" />
            </div>
          </div>
        </div>
      </div>
      <div className={`${CONTAINER} relative z-10 -mt-[200px] max-sm:-mt-[150px]`}>
        <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1 max-sm:gap-5">
          <HelpCardShape />
          <HelpCardShape />
        </div>
      </div>
      <div className="mt-[calc(var(--space-section)*0.8)] max-sm:mt-[calc(var(--space-section)*1.25)] sm:px-3">
        <div className="mx-auto max-w-[1440px] sm:rounded-band sm:bg-brand-tint sm:py-[calc(var(--space-section)*0.6)]">
          <div className={`${CONTAINER} flex flex-col items-center max-sm:pb-10`}>
            <Skeleton className={`h-10 w-[min(420px,80%)] max-sm:h-8 ${BAR}`} />
            <Skeleton className={`mt-4 h-5 w-[min(520px,100%)] ${BAR}`} />
            <Skeleton className="mt-8 h-11 w-[min(640px,100%)] rounded-panel" />
            <Skeleton className="mt-6 h-[min(52dvh,460px)] w-full rounded-panel" />
          </div>
        </div>
      </div>
    </>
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

// The team screens. Each outline copies the loading state its page draws
// while its data comes in, so the outline never jumps to another shape.
interface ScreenShape {
  // Classes of the frame around the bar and the page, when the page has one.
  frame?: string;
  // Classes of the page's main element.
  main: string;
  body: ReactNode;
}

const FIELD_MAIN = `${SHELL} flex min-h-[calc(100dvh-56px)] flex-col gap-6 pt-6 pb-6`;
const DASH_MAIN = `${SHELL} flex min-h-[calc(100dvh-56px)] flex-col gap-5 pt-7 pb-8 max-sm:pt-5`;
const PANEL_BOX = "rounded-panel border border-line bg-surface";

// The control room: the map on the left and the run panel on the right.
function ControlShape() {
  return (
    <div className="mx-auto grid w-full gap-3 p-3 max-lg:grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[minmax(0,1fr)] lg:px-6 lg:py-4">
      <Skeleton className="rounded-panel max-lg:h-[300px] lg:min-h-0" />
      <div className={`${PANEL_BOX} flex min-h-0 flex-col overflow-hidden`}>
        <div className="flex flex-col gap-2 border-b border-line p-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
        <div className="border-t border-line p-4">
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

// Crew and shelter: a small label and the title, then the main card and the side card.
function FieldShape({ title, main, side }: { title: string; main: string; side: string }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className={`h-7 ${title}`} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Skeleton className={`w-full rounded-panel ${main}`} />
        <Skeleton className={`w-full rounded-panel ${side}`} />
      </div>
    </div>
  );
}

function VolunteerShape() {
  return (
    <div className="mx-auto grid w-full max-w-[1152px] grid-cols-[360px_minmax(0,1fr)] items-start gap-6 max-lg:grid-cols-1 max-lg:gap-5">
      <Skeleton className="h-[420px] w-full rounded-panel max-lg:h-[140px] lg:h-[calc(100svh-104px)]" />
      <Skeleton className="h-[420px] w-full rounded-panel lg:h-[calc(100svh-104px)]" />
    </div>
  );
}

// The replay: the deck, the line under it, then the three panels.
function NightShape() {
  return (
    <div className={`${SHELL} flex flex-col gap-3 pt-4 pb-4`}>
      <Skeleton className="h-[136px] w-full rounded-panel" />
      <Skeleton className={`mx-auto h-4 w-48 ${BAR}`} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,372px)_minmax(0,1fr)] min-[1120px]:h-[calc(100dvh-266px)] min-[1120px]:max-h-[640px] min-[1120px]:min-h-[400px] min-[1120px]:grid-cols-[372px_minmax(0,1fr)_300px] xl:grid-cols-[420px_minmax(0,1fr)_360px]">
        <Skeleton className="h-full min-h-[300px] rounded-panel" />
        <Skeleton className="h-full min-h-[300px] rounded-panel" />
        <Skeleton className="h-full min-h-[300px] rounded-panel max-[1119px]:md:col-span-2" />
      </div>
    </div>
  );
}

// A team page that is not the live screen: its title and line, then its list.
function DashShape({ children }: { children: ReactNode }) {
  return (
    <>
      <div>
        <Skeleton className={`h-11 w-[min(280px,70%)] max-sm:h-8 ${BAR}`} />
        <Skeleton className={`mt-2.5 h-4 w-[min(540px,95%)] ${BAR}`} />
        <Skeleton className={`mt-2 h-4 w-[min(220px,45%)] ${BAR}`} />
      </div>
      {children}
    </>
  );
}

function screenShapeFor(p: string): ScreenShape {
  switch (p) {
    case "/control":
      return {
        frame: "flex min-h-dvh flex-col lg:h-dvh",
        main: "w-full lg:flex lg:min-h-0 lg:flex-1 lg:flex-col max-sm:pb-[60px]",
        body: <ControlShape />,
      };
    case "/crew":
      return {
        main: FIELD_MAIN,
        body: <FieldShape title="w-56" main="h-[420px] max-lg:h-[320px]" side="h-[220px]" />,
      };
    case "/shelter":
      return {
        main: FIELD_MAIN,
        body: <FieldShape title="w-64" main="h-[300px]" side="h-[240px]" />,
      };
    case "/volunteer":
      return { main: `${SHELL} pt-6 pb-24 lg:pb-6`, body: <VolunteerShape /> };
    case "/night":
      return { main: "", body: <NightShape /> };
    case "/control/history":
    case "/crew/history":
    case "/shelter/history":
      return {
        main: DASH_MAIN,
        body: (
          <DashShape>
            <div className="flex flex-col gap-4">
              <Skeleton className="h-[84px] w-full rounded-panel" />
              <Skeleton className="h-14 w-full rounded-panel" />
              <Skeleton className="h-[132px] w-full rounded-panel" />
              <Skeleton className="h-[132px] w-full rounded-panel" />
            </div>
          </DashShape>
        ),
      };
    case "/control/shelters":
      return {
        main: DASH_MAIN,
        body: (
          <DashShape>
            <div className="flex flex-col gap-4">
              <Skeleton className="h-[84px] w-full rounded-panel" />
              <Skeleton className="h-[420px] w-full rounded-panel" />
            </div>
          </DashShape>
        ),
      };
    case "/shelter/blankets":
      return {
        main: DASH_MAIN,
        body: (
          <DashShape>
            <div className={`${PANEL_BOX} flex flex-col gap-5 p-5`}>
              <div>
                <Skeleton className={`h-4 w-[min(280px,80%)] ${BAR}`} />
                <Skeleton className={`mt-2 h-3.5 w-[min(320px,90%)] ${BAR}`} />
              </div>
              <Skeleton className="h-[120px] w-full rounded-control" />
            </div>
          </DashShape>
        ),
      };
    default:
      return {
        main: FIELD_MAIN,
        body: (
          <DashShape>
            <Skeleton className="h-[min(56dvh,460px)] w-full rounded-panel" />
          </DashShape>
        ),
      };
  }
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

// Team screens and the replay use the top bar and the wider shell.
const SCREENS = ["/control", "/crew", "/shelter", "/volunteer", "/night"];
export function isScreen(path: string) {
  return SCREENS.some((p) => path === p || path.startsWith(`${p}/`));
}

// The same for the working screens: control room, crew, shelter, volunteer, replay.
// A team screen shows its side menu at once, from the page being opened.
export function ScreenSkeleton({ path }: { path?: string }) {
  const p = path?.replace(/\/+$/, "") || "";
  const shape = screenShapeFor(p);
  return (
    <div className={shape.frame}>
      <TopBar path={p || undefined} />
      <main
        aria-busy="true"
        data-testid="page-loading"
        data-shape={p || "other"}
        className={shape.main}
      >
        {shape.body}
      </main>
    </div>
  );
}

// Picks the outline for any address: a team screen or a public page.
export function SkeletonFor({ path }: { path: string }) {
  return isScreen(path) ? <ScreenSkeleton path={path} /> : <PublicSkeleton path={path} />;
}
