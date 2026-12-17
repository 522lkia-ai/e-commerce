import type { AuthUser } from "@/redux/slices/authSlice";

export const AUTH_KEY = "pos-auth";

export interface StoredSession {
  token: string;
  user: AuthUser;
}

function read(storage: Storage): StoredSession | null {
  try {
    const raw = storage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

/** The saved session: "keep me signed in" lives in localStorage, a plain sign-in in sessionStorage. */
export function loadSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  return read(localStorage) ?? read(sessionStorage);
}

export function saveSession(session: StoredSession, remember: boolean): void {
  clearSession();
  try {
    (remember ? localStorage : sessionStorage).setItem(AUTH_KEY, JSON.stringify(session));
  } catch {
    /* storage unavailable: the session lasts until reload */
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
  } catch {
    /* storage unavailable */
  }
}
