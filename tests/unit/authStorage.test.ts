import { describe, it, expect, beforeEach } from "vitest";
import { AUTH_KEY, clearSession, loadSession, saveSession, type StoredSession } from "@/core/auth/authStorage";

const session: StoredSession = {
  token: "demo-token",
  user: { name: "Admin", email: "admin@dreamspos.com", role: "Store Manager" },
};

describe("authStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("keeps a remembered session in localStorage", () => {
    saveSession(session, true);
    expect(localStorage.getItem(AUTH_KEY)).toBeTruthy();
    expect(sessionStorage.getItem(AUTH_KEY)).toBeNull();
  });

  it("keeps a plain sign-in in sessionStorage", () => {
    saveSession(session, false);
    expect(sessionStorage.getItem(AUTH_KEY)).toBeTruthy();
    expect(localStorage.getItem(AUTH_KEY)).toBeNull();
  });

  it("reads the session back", () => {
    saveSession(session, true);
    expect(loadSession()).toEqual(session);
  });

  it("replaces the previous session instead of keeping both", () => {
    saveSession({ ...session, token: "remembered" }, true);
    saveSession({ ...session, token: "temporary" }, false);
    expect(loadSession()?.token).toBe("temporary");
    expect(localStorage.getItem(AUTH_KEY)).toBeNull();
  });

  it("clears both storages", () => {
    saveSession(session, true);
    clearSession();
    expect(loadSession()).toBeNull();
    expect(localStorage.getItem(AUTH_KEY)).toBeNull();
    expect(sessionStorage.getItem(AUTH_KEY)).toBeNull();
  });

  it("ignores a broken payload", () => {
    localStorage.setItem(AUTH_KEY, "{not json");
    expect(loadSession()).toBeNull();
  });
});
