import { apiClient } from "../client";
import { apiConfig } from "../config";
import { DEMO } from "@/core/auth/demo";
import type { AuthUser } from "@/redux/slices/authSlice";

export interface Session {
  token: string;
  user: AuthUser;
}

/** Error whose message is safe to show next to the field it names. */
export class AuthError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.field = field;
  }
}

const wait = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms));

/** Auth calls. Mock mode checks the demo account; otherwise the same calls go to `/auth/*`. */
export const authService = {
  async login(email: string, password: string): Promise<Session> {
    if (!apiConfig.useMock) return (await apiClient.post<Session>("/auth/login", { email, password })).data;
    await wait();
    if (email.trim().toLowerCase() === DEMO.email && password === DEMO.password) {
      return { token: "demo-token", user: { ...DEMO.user } };
    }
    throw new AuthError("Incorrect email or password. Try the demo account below.", "password");
  },

  async register(input: { name: string; email: string; password: string }): Promise<void> {
    if (!apiConfig.useMock) {
      await apiClient.post("/auth/register", input);
      return;
    }
    await wait();
  },

  async forgotPassword(email: string): Promise<void> {
    if (!apiConfig.useMock) {
      await apiClient.post("/auth/forgot-password", { email });
      return;
    }
    await wait();
  },

  async resetPassword(password: string): Promise<void> {
    if (!apiConfig.useMock) {
      await apiClient.post("/auth/reset-password", { password });
      return;
    }
    await wait();
  },

  /** Email and two-step codes. */
  async verifyCode(code: string): Promise<Session> {
    if (!apiConfig.useMock) return (await apiClient.post<Session>("/auth/verify", { code })).data;
    await wait();
    if (code === DEMO.code) return { token: "demo-token", user: { ...DEMO.user } };
    throw new AuthError("That code is not right. Try again.");
  },

  async unlock(password: string): Promise<void> {
    if (!apiConfig.useMock) {
      await apiClient.post("/auth/unlock", { password });
      return;
    }
    await wait(500);
    if (password !== DEMO.password) throw new AuthError("Incorrect password.", "password");
  },
};
