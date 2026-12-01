// Central place for API settings. No imports from axios here, so it is safe to
// use anywhere (adapters, tests, mock server).

const DEFAULT_API_URL = "http://localhost:5000/api";

// VITE_API_URL may be written with or without "/api":
//   http://localhost:5000      ->  http://localhost:5000/api
//   http://localhost:5000/api  ->  http://localhost:5000/api
const rawApiUrl = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");
export const API_URL = /\/api$/.test(rawApiUrl) ? rawApiUrl : `${rawApiUrl}/api`;

// true  -> fake in-browser data (see api/mock). Anything else -> real server.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

// e.g. http://localhost:5000  (used to build image URLs like /uploads/a.png)
export const API_ORIGIN = (() => {
  try {
    return new URL(API_URL).origin;
  } catch {
    return "";
  }
})();

// Fired by the axios interceptor when the server says our token is no longer valid.
export const AUTH_LOGOUT_EVENT = "pickify:auth-logout";

// The server returns image paths like "/uploads/abc.png". Browsers would look for
// them on the React dev server (port 5173), so we prefix the API origin.
// Absolute URLs, data: and blob: URLs are returned untouched.
export function assetUrl(path) {
  if (!path || typeof path !== "string") return null;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}
