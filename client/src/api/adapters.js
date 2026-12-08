// ADAPTERS = the only place that knows what the server's JSON looks like.
//
// The backend (Mongoose + Express) can answer in slightly different shapes:
//   { token, user }   or   { data: { token, user } }   or   flat { _id, name, token }
// Our pages never deal with that. They always receive the clean objects built
// here (with `id`, never `_id`). If the backend team changes a field name, you
// fix it in THIS file and nothing else.

import { assetUrl } from "./config";

// ---------- small helpers ----------

/** Works for "abc123", { _id: "abc123" } and { id: "abc123" }. */
export const getId = (value) => {
  if (value && typeof value === "object") return value._id ?? value.id ?? null;
  return value ?? null;
};

/** Compares two ids (or populated documents) safely. */
export const sameId = (a, b) => {
  const x = getId(a);
  const y = getId(b);
  return x !== null && y !== null && String(x) === String(y);
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// ---------- users & auth ----------

export function normalizeUser(raw) {
  if (!isObject(raw)) return null;
  return {
    id: getId(raw),
    name: raw.name ?? "",
    email: raw.email ?? "",
    phone: raw.phone ?? "",
    faculty: raw.faculty ?? "",
    bio: raw.bio ?? "",
    avatar: assetUrl(raw.avatar),
    role: raw.role ?? "student",
  };
}

/** For GET /users/me and PUT /users/me. */
export function normalizeUserResponse(data) {
  return normalizeUser(data?.user ?? data?.data?.user ?? data?.data ?? data);
}

/** For /auth/register and /auth/login. Register may not return a token. */
export function normalizeAuthResponse(data) {
  const root = isObject(data?.data) && !data?.token ? data.data : data;
  const rawUser = root?.user ?? (root?._id || root?.id ? root : null);
  return {
    token: root?.token ?? root?.accessToken ?? null,
    user: normalizeUser(rawUser),
  };
}
