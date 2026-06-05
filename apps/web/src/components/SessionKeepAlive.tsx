"use client";

import { useEffect } from "react";
import { authApi } from "@/lib/api";
import { getRefreshToken } from "@/lib/session";

/** Refresh JWT in the background so long editing sessions do not expire on Save. */
export function SessionKeepAlive() {
  useEffect(() => {
    if (!getRefreshToken()) return;

    const tick = () => {
      authApi.refresh().catch(() => {
        /* 401 handled on next API call */
      });
    };

    tick();
    const id = window.setInterval(tick, 10 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  return null;
}
