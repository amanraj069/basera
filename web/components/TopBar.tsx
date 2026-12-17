import Link from "next/link";
import { Mark } from "./Mark";
import { LiveClock } from "./LiveClock";
import { shortDate } from "@/lib/api";

export function TopBar({ night, role }: { night?: string; role?: string }) {
  return (
    <header className="h-14 border-b border-line bg-surface">
      <div className="mx-auto flex h-full max-w-[560px] items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 rounded-control">
          <Mark />
          <span className="font-display text-[20px] leading-none font-[700] tracking-[-0.02em]">
            basera
          </span>
        </Link>
        <span className="type-mono text-text-2">{night ? shortDate(night) : ""}</span>
        <span className="ml-auto flex items-center gap-3">
          <LiveClock />
          {role && <span className="type-body-sm text-text-2">{role}</span>}
        </span>
      </div>
    </header>
  );
}
