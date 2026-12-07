"use client";

import { useEffect, useState } from "react";

/**
 * For NumberFlow: the first time a value is shown, show 0 for a frame and then
 * the value, so its digits roll up from zero instead of appearing in place.
 * After that, values pass straight through (NumberFlow rolls changes on its
 * own), so hiding and showing it again doesn't replay the roll-up.
 * Pass `undefined` while the number isn't on screen; with `enabled` false the
 * value is returned as is.
 */
export function useRollUp(value: number | undefined, enabled = true): number | undefined {
  const [arrived, setArrived] = useState(!enabled);
  const shown = value !== undefined;

  useEffect(() => {
    if (!shown || arrived) return;
    // Let NumberFlow mount at 0, then roll to the value
    const id = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(id);
  }, [shown, arrived]);

  if (!shown) return undefined;
  return arrived ? value : 0;
}
