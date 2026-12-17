import { useCallback, useEffect, useState } from "react";

/** Counts down from `seconds`; `restart` starts it again. */
export function useResendTimer(seconds = 30) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const restart = useCallback(() => setLeft(seconds), [seconds]);
  return { left, restart, label: left > 0 ? `Resend code in ${left}s` : "Resend code" };
}
