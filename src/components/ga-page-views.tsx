"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { gaPageView } from "@/src/lib/ga";

/** Reports each page the visitor moves to inside the site (see lib/ga.ts). */
export function GaPageViews() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    // gtag.js reports the page the visitor lands on itself.
    if (first.current) {
      first.current = false;
      return;
    }
    gaPageView();
  }, [pathname]);

  return null;
}
