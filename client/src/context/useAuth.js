import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

/**
 * const { user, isAuthenticated, loading, login, logout, updateUser } = useAuth();
 *
 *  user            the logged-in user ({ id, name, email, phone, faculty, avatar, role }) or null
 *  isAuthenticated true when user is not null
 *  loading         true only while we restore a saved session on page load
 *  login(email, password)   resolves with the user, throws on wrong credentials
 *  logout()
 *  updateUser(changes)      merges new data into `user` (after editing the profile)
 */
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth() must be used inside <AuthProvider>.");
  return value;
}
