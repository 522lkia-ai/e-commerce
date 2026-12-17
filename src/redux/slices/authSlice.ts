import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { loadSession } from "@/core/auth/authStorage";

export interface AuthUser {
  name: string;
  email: string;
  role: string;
}

export interface AuthState {
  token: string | null;
  user: AuthUser | null;
}

const saved = loadSession();
const initialState: AuthState = { token: saved?.token ?? null, user: saved?.user ?? null };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    signedIn(_state, action: PayloadAction<{ token: string; user: AuthUser }>) {
      return action.payload;
    },
    signedOut() {
      return { token: null, user: null };
    },
  },
});

export const { signedIn, signedOut } = authSlice.actions;
export default authSlice.reducer;
