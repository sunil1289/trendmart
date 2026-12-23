import { useEffect, useState } from "react";

/**
 * Counts down to an absolute timestamp (ms). The remaining time is computed from the target on EVERY render
 * (never cached), so it is correct immediately when a new target is set and when the browser throttles
 * timers in a background tab. The interval only forces a re-render about four times per second.
 * Returns the remaining whole seconds (0 when finished or when no target is set).
 */
export function useCountdown(targetMs) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!targetMs) return undefined;
    const id = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [targetMs]);

  return targetMs ? Math.max(0, Math.ceil((targetMs - Date.now()) / 1000)) : 0;
}

export const formatClock = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};
