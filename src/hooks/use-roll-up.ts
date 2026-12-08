"use client";

import { useEffect, useState } from "react";

/**
 * For RollingNumber's `zeroed`: true for the first frame a number is shown,
 * so it paints as zeros in the value's own shape ("00,000,000") and then rolls
 * up to the value without changing width. After that it stays false, so hiding
 * and showing the number again doesn't replay the roll-up.
 * Pass `shown` false while the number isn't on screen; with `enabled` false
 * there is no roll-up.
 */
export function useRollUp(shown: boolean, enabled = true): boolean {
  const [arrived, setArrived] = useState(!enabled);

  useEffect(() => {
    if (!shown || arrived) return;
    // Let the zeros paint, then roll to the value
    const id = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(id);
  }, [shown, arrived]);

  return shown && !arrived;
}
