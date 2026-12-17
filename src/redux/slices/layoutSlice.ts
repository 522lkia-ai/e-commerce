import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { THEME_KEY } from "@/environment";

export type Theme = "light" | "dark";

export interface LayoutState {
  theme: Theme;
  /** Off-canvas rail drawer (below lg). */
  sidebarOpen: boolean;
  outlet: string;
}

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage unavailable: use the page default */
  }
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

const initialState: LayoutState = {
  theme: readTheme(),
  sidebarOpen: false,
  outlet: "Main Store · Downtown",
};

const layoutSlice = createSlice({
  name: "layout",
  initialState,
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    setOutlet(state, action: PayloadAction<string>) {
      state.outlet = action.payload;
    },
  },
});

export const { toggleTheme, setSidebarOpen, setOutlet } = layoutSlice.actions;
export default layoutSlice.reducer;
