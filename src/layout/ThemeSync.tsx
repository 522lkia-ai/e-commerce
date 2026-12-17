import { useEffect } from "react";
import { useAppSelector } from "@/redux/hooks";
import { THEME_KEY } from "@/environment";

/** Applies the theme from the store to <html data-theme> and remembers it. */
export default function ThemeSync() {
  const theme = useAppSelector((s) => s.layout.theme);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);
  return null;
}
