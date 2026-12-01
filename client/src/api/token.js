// Keeps the JWT between page reloads.
// localStorage can throw (private mode, blocked storage), so every access is
// wrapped in try/catch and we also keep a copy in memory for the current tab.

const TOKEN_KEY = "pickify_token";
let memoryToken = null;

export const tokenStorage = {
  get() {
    if (memoryToken) return memoryToken;
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  set(token) {
    memoryToken = token;
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: the in-memory copy still works for this tab */
    }
  },

  remove() {
    memoryToken = null;
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clean up */
    }
  },
};
