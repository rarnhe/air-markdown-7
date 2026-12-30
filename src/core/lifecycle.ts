import type { ClockPort } from "../port/clock-port.ts";
import { SESSION_TIMEOUT_MS, CLOSE_GRACE_MS } from "../shared/protocol.ts";
export function createPageLifecycle(now: ClockPort) {
  let until = now() + SESSION_TIMEOUT_MS;
  let closed = false;
  let busy = false;
  function expired() {
    return !busy && now() >= until;
  }
  return {
    expired,
    active: () => !closed && !busy && !expired(),
    renew() {
      if (!closed) until = now() + SESSION_TIMEOUT_MS;
    },
    close() {
      closed = true;
      until = now() + CLOSE_GRACE_MS;
    },
    // Synchronous native pickers can block longer than the idle deadline.
    protect<T>(operation: () => T): T {
      busy = true;
      try {
        return operation();
      } finally {
        busy = false;
        until = now() + SESSION_TIMEOUT_MS;
      }
    },
  };
}
