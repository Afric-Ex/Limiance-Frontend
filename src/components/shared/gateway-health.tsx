"use client";

import { useEffect } from "react";
import { referenceService } from "@/src/services/reference";

/**
 * One-shot gateway liveness probe (`GET /ping`). Best effort and silent:
 * the app is fully functional without it, but a successful response lets us
 * confirm the REST gateway is reachable independently of the WebSocket.
 */
export function GatewayHealth() {
  useEffect(() => {
    let active = true;
    referenceService
      .ping()
      .then((res) => {
        if (active && process.env.NODE_ENV !== "production") {
          console.debug("[gateway] ping ok", res);
        }
      })
      .catch(() => {
        // Non-blocking: authenticated screens surface real errors on their own.
      });
    return () => {
      active = false;
    };
  }, []);

  return null;
}
