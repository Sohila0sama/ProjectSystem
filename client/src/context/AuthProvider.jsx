import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./useAuth";
import { loginRequest } from "../api/auth";
import { getMyProfile } from "../api/profile";
import { AUTH_LOGOUT_EVENT } from "../api/config";
import { tokenStorage } from "../api/token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is saved we must ask the server who it belongs to before we know
  // whether the visitor is logged in. Until then `loading` is true.
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));

  // Restore the session when the page loads / refreshes.
  useEffect(() => {
    if (!tokenStorage.get()) return undefined;

    let cancelled = false;
    getMyProfile()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch((error) => {
        // 401 is already handled by the axios interceptor (token removed).
        // For other problems (server down) we simply show the logged-out UI.
        if (!cancelled && error?.response?.status === 401) tokenStorage.remove();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // The axios interceptor announces "your token is invalid" through this event.
  useEffect(() => {
    const onForcedLogout = () => setUser(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, onForcedLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onForcedLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: loggedIn } = await loginRequest({ email, password });
    tokenStorage.set(token);

    // The login answer may not include phone/faculty/avatar, so we ask once
    // for the complete profile. If that extra call fails we keep what we have.
    let fullUser = loggedIn;
    try {
      fullUser = (await getMyProfile()) ?? loggedIn;
    } catch {
      /* use the login response */
    }
    setUser(fullUser);
    return fullUser;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.remove();
    setUser(null);
  }, []);

  const updateUser = useCallback((changes) => {
    setUser((current) => (current ? { ...current, ...changes } : current));
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isModerator: user?.role === "moderator",
      loading,
      login,
      logout,
      updateUser,
    }),
    [user, loading, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
