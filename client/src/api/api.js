// The one axios instance the whole app uses.
//
//   import api from "../api/api";
//   const { data } = await api.get("/listings");
//
// It does two things for you:
//   1. adds  Authorization: Bearer <token>  to every request automatically
//   2. if the server answers 401 for a logged-in user, clears the token and
//      tells AuthContext (through an event) so the app logs the user out.

import axios from "axios";
import { API_URL, AUTH_LOGOUT_EVENT } from "./config";
import { tokenStorage } from "./token";

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only react when we actually had a token. A 401 from a wrong password at
    // login time (no token yet) must stay a normal error for the form.
     const isPasswordCheck = error.config?.url?.endsWith("/users/me/password");
if (error.response?.status === 401 && tokenStorage.get() && !isPasswordCheck) {
    tokenStorage.remove();
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
    }
    return Promise.reject(error);
  }
);

const STATUS_MESSAGES = {
  400: "Some of the information you sent is not valid.",
  401: "Please log in and try again.",
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  409: "That already exists.",
  413: "That file is too large.",
  429: "Too many attempts. Please wait a moment and try again.",
};

/**
 * Turns ANY error into one short sentence you can show to the user.
 * Understands the usual Express shapes:
 *   { message: "..." }   { error: "..." }   { errors: [{ msg: "..." }] }
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const response = error?.response;

  if (response) {
    const data = response.data;
    if (typeof data === "string" && data.length > 0 && data.length < 200 && !data.includes("<")) {
      return data;
    }
    if (typeof data?.message === "string" && data.message) return data.message;
    if (typeof data?.error === "string" && data.error) return data.error;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      const first = data.errors[0];
      const text = typeof first === "string" ? first : first?.msg || first?.message;
      if (text) return text;
    }
    if (response.status >= 500) return "Something went wrong on our side. Please try again soon.";
    return STATUS_MESSAGES[response.status] || fallback;
  }

  if (error?.code === "ERR_NETWORK") {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "The server took too long to respond. Please try again.";
  }
  return error?.message || fallback;
}

export default api;
