// Auth + profile requests. Every function returns clean objects (see adapters.js)
// and throws on failure. Use getErrorMessage(err) from api.js to show the reason.

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import { normalizeAuthResponse, normalizeUserResponse } from "./adapters";

/** POST /auth/register  ->  { token?, user? }  (the server may or may not log you in) */
export async function registerRequest({ name, email, password }) {
  const payload = { name, email, password };
  const data = USE_MOCK
    ? await (await getMockApi()).register(payload)
    : (await api.post("/auth/register", payload)).data;
  return normalizeAuthResponse(data);
}

/** POST /auth/login  ->  { token, user } */
export async function loginRequest({ email, password }) {
  const payload = { email, password };
  const data = USE_MOCK
    ? await (await getMockApi()).login(payload)
    : (await api.post("/auth/login", payload)).data;
  const result = normalizeAuthResponse(data);
  if (!result.token) throw new Error("Login failed: the server did not send a token.");
  return result;
}

/** GET /users/me  ->  user */
export async function fetchMe() {
  const data = USE_MOCK ? await (await getMockApi()).getMe() : (await api.get("/users/me")).data;
  return normalizeUserResponse(data);
}

/** PUT /users/me  ->  updated user.  `changes` may hold name, phone, faculty, avatar. */
export async function updateMeRequest(changes) {
  const data = USE_MOCK
    ? await (await getMockApi()).updateMe(changes)
    : (await api.put("/users/me", changes)).data;
  const updated = normalizeUserResponse(data);
  // Some servers answer only { message: "Updated" }: then ask for the fresh profile.
  return updated?.id ? updated : fetchMe();
}
