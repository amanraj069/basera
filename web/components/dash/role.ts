import type { Role } from "@/lib/session";

// Which team a path belongs to, or null for a public page.
export function roleOf(path: string): Role | null {
  if (path.startsWith("/control")) return "officer";
  if (path.startsWith("/crew")) return "crew";
  if (path.startsWith("/shelter")) return "caretaker";
  if (path.startsWith("/volunteer")) return "volunteer";
  return null;
}
