export const PROTOCOL = "v1";
export const ROUTE = "/" + PROTOCOL + "/";
export const MAX_REQUEST_BYTES = 8388608;
export const HEARTBEAT_MS = 15000;
export const CLOSE_GRACE_MS = 1800;
export const SESSION_TIMEOUT_MS = 120000;
export type Action = "open" | "beat" | "close" | "select" | "create";
export function requestBody(credential: string, body = "") {
  return credential + "\n" + body;
}
