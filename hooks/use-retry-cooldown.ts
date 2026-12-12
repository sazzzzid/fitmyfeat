"use client";

import { useEffect, useState } from "react";

/** Counts down after a 429 so a form can keep its submit button disabled until `Retry-After`. */
export function useRetryCooldown() {
  const [until, setUntil] = useState<number | null>(null);
  // Read the clock only in `start` and the timer. Prerendering must not depend on the time.
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (until === null) {
      return;
    }
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= until) {
        setUntil(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [until]);

  const secondsLeft = until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));

  return {
    secondsLeft,
    start(seconds: number) {
      const current = Date.now();
      setNow(current);
      setUntil(seconds > 0 ? current + seconds * 1000 : null);
    },
  };
}
