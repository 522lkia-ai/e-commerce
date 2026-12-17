import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { AuthError, authService } from "@/core/api/services/authService";
import { DEMO } from "@/core/auth/demo";

/** The mock service waits 700 ms before answering; fake timers let the tests run instantly. */
const flush = async (ms = 800) => {
  await vi.advanceTimersByTimeAsync(ms);
};

describe("authService in mock mode", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("signs the demo account in", async () => {
    const p = authService.login(DEMO.email, DEMO.password);
    await flush();
    const session = await p;
    expect(session.token).toBe("demo-token");
    expect(session.user.email).toBe(DEMO.email);
    expect(session.user.role).toBe("Store Manager");
  });

  it("accepts the email whatever its case and spacing", async () => {
    const p = authService.login("  ADMIN@DreamsPOS.com  ", DEMO.password);
    await flush();
    await expect(p).resolves.toBeTruthy();
  });

  it("refuses a wrong password and names the field", async () => {
    const p = authService.login(DEMO.email, "wrong-password").catch((e) => e);
    await flush();
    const err = await p;
    expect(err).toBeInstanceOf(AuthError);
    expect((err as AuthError).field).toBe("password");
  });

  it("refuses an unknown account", async () => {
    const p = authService.login("nobody@example.com", DEMO.password).catch((e) => e);
    await flush();
    expect(await p).toBeInstanceOf(AuthError);
  });

  it("verifies the demo code", async () => {
    const p = authService.verifyCode(DEMO.code);
    await flush();
    await expect(p).resolves.toMatchObject({ token: "demo-token" });
  });

  it("refuses a wrong code", async () => {
    const p = authService.verifyCode("000000").catch((e) => e);
    await flush();
    expect(await p).toBeInstanceOf(AuthError);
  });

  it("unlocks with the demo password", async () => {
    const p = authService.unlock(DEMO.password);
    await flush();
    await expect(p).resolves.toBeUndefined();
  });

  it("refuses a wrong unlock password", async () => {
    const p = authService.unlock("nope").catch((e) => e);
    await flush();
    expect(await p).toBeInstanceOf(AuthError);
  });

  it("answers the register, forgot and reset calls", async () => {
    const p = authService.register({ name: "Ada", email: "ada@example.com", password: "Admin@123" });
    await flush();
    await expect(p).resolves.toBeUndefined();

    const f = authService.forgotPassword("ada@example.com");
    await flush();
    await expect(f).resolves.toBeUndefined();

    const r = authService.resetPassword("Admin@123");
    await flush();
    await expect(r).resolves.toBeUndefined();
  });
});
