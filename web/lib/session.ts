"use client";

// The signed in role, kept for this browser tab only.

import { useCallback, useEffect, useState } from "react";
import { API_URL, ApiError, readJson, withTimeout } from "./api";

export type Role = "officer" | "crew" | "caretaker" | "volunteer";
export interface Session {
  user: string;
  role: Role;
  accessToken: string;
  expiresAt: number;
}

const KEY = "basera-session";
const listeners = new Set<() => void>();

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const s = (JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Session | null) ?? memory;
    return s && s.expiresAt > Date.now() + 60_000 ? s : null;
  } catch {
    return memory && memory.expiresAt > Date.now() + 60_000 ? memory : null;
  }
}

// Kept in memory too, so a tab with blocked storage still works.
let memory: Session | null = null;

function save(s: Session | null) {
  memory = s;
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked. The in memory copy carries on.
  }
  listeners.forEach((l) => l());
}

export async function signInAs(user: string): Promise<Session> {
  const res = await fetch(
    `${API_URL}/demo/session`,
    withTimeout({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ user }),
    }),
  );
  if (!res.ok) throw new ApiError(res.status, "sign in");
  const s = await readJson<Session>(res);
  save(s);
  return s;
}

export function signOut() {
  save(null);
}

export function useSession(): { session: Session | null; ready: boolean } {
  const [state, setState] = useState<{ session: Session | null; ready: boolean }>({
    session: null,
    ready: false,
  });
  const refresh = useCallback(() => setState({ session: readSession(), ready: true }), []);
  useEffect(() => {
    refresh();
    listeners.add(refresh);
    return () => {
      listeners.delete(refresh);
    };
  }, [refresh]);
  return state;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const s = readSession();
  if (!s) {
    // The hour is up. Drop the session so the screen signs in again,
    // the same as when the server answers 401.
    save(null);
    throw new ApiError(401, "sign in");
  }
  const res = await fetch(
    `${API_URL}${path}`,
    withTimeout({
      ...init,
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        authorization: `Bearer ${s.accessToken}`,
      },
    }),
  );
  if (res.status === 401) save(null);
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).error ?? "");
  return readJson<T>(res);
}

export const getAuthed = <T>(path: string) => call<T>(path);
export const postAuthed = <T>(path: string, body: unknown) =>
  call<T>(path, { method: "POST", body: JSON.stringify(body) });
