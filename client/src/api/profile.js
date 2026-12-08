// Profile requests (needs login except getPublicProfile).
//   GET /profile/me        -> { user }   (name, email, phone, faculty, avatar, bio, role)
//   PUT /profile/me        -> { user }   body { name, phone, faculty, bio, avatar }
//   GET /profile/:userId   -> public profile (open to visitors)
//   PUT /users/me/password -> { message }   body { currentPassword, newPassword }

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import { normalizeUserResponse } from "./adapters";
import { normalizePublicProfile } from "./requestAdapters";

/** The logged-in user's full profile. */
export async function getMyProfile() {
  const data = USE_MOCK ? await (await getMockApi()).getMyProfile() : (await api.get("/profile/me")).data;
  return normalizeUserResponse(data);
}

/** `changes` may hold name, phone, faculty, bio, avatar. Returns the updated profile. */
export async function updateMyProfile(changes) {
  const data = USE_MOCK
    ? await (await getMockApi()).updateMyProfile(changes)
    : (await api.put("/profile/me", changes)).data;
  const updated = normalizeUserResponse(data);
  // Some servers answer only { message }: then ask for the fresh profile.
  return updated?.id ? updated : getMyProfile();
}

/** A seller's public page: { id, name, faculty, bio, avatar, memberSince, listingsCount, ratingAvg }. */
export async function getPublicProfile(userId) {
  const data = USE_MOCK
    ? await (await getMockApi()).getPublicProfile(userId)
    : (await api.get(`/profile/${userId}`)).data;
  return normalizePublicProfile(data);
}

/** PUT /users/me/password   body { currentPassword, newPassword }  (wrong current password -> 401) */
export async function changeMyPassword({ currentPassword, newPassword }) {
  const payload = { currentPassword, newPassword };
  if (USE_MOCK) {
    await (await getMockApi()).changeMyPassword(payload);
    return;
  }
  await api.put("/users/me/password", payload);
}
