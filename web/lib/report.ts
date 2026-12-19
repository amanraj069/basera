// One place to note that something failed, without ever writing personal data.
// Only the scope, the error name and the status or code are logged. The
// message, the request body and any coordinates are left out on purpose.
export function reportError(scope: string, err: unknown): void {
  const e = err as { name?: string; status?: number; code?: string } | null;
  const parts = [e?.name, e?.status, e?.code].filter((v) => v !== undefined && v !== "");
  console.warn(`[basera] ${scope}`, parts.join(" "));
}
