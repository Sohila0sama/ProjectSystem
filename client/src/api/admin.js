// Moderator requests (every one needs a logged-in moderator, otherwise 403).
//   GET /admin/stats
//   GET /admin/users?q=&role=&page=&limit=
//   GET /admin/listings?q=&status=&category=&page=&limit=
// Deleting a listing uses deleteListing() from ./listings (the server lets moderators do it).

import api from "./api";
import { USE_MOCK } from "./config";
import { getMockApi } from "./mock/getMock";
import { assetUrl } from "./config";
import { getId } from "./adapters";
import { normalizeListingsResponse } from "./listingAdapters";

const withoutEmpty = (object) =>
  Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  );

const num = (value) => Number(value ?? 0);

function normalizeGroup(group) {
  const byKey = group?.byRole ?? group?.byStatus ?? group?.byCategory ?? {};
  return Object.entries(byKey).map(([key, count]) => ({ key, count: num(count) }));
}

/** GET /admin/stats -> { users, listings, requests, reviews, usersByRole, ... } */
export async function getAdminStats() {
  const data = USE_MOCK
    ? await (await getMockApi()).getAdminStats()
    : (await api.get("/admin/stats")).data;
  return {
    usersTotal: num(data?.users?.total),
    listingsTotal: num(data?.listings?.total),
    requestsTotal: num(data?.requests?.total),
    reviewsTotal: num(data?.reviews?.total),
    usersByRole: normalizeGroup(data?.users),
    listingsByStatus: normalizeGroup({ byStatus: data?.listings?.byStatus }),
    listingsByCategory: normalizeGroup({ byCategory: data?.listings?.byCategory }),
    requestsByStatus: normalizeGroup({ byStatus: data?.requests?.byStatus }),
  };
}

function normalizeAdminUser(raw) {
  const profile = raw?.profile && typeof raw.profile === "object" ? raw.profile : {};
  return {
    id: getId(raw),
    name: raw?.name ?? "",
    email: raw?.email ?? "",
    role: raw?.role ?? "student",
    phone: profile.phone ?? raw?.phone ?? "",
    faculty: profile.faculty ?? raw?.faculty ?? "",
    avatar: assetUrl(profile.avatar ?? raw?.avatar),
    createdAt: raw?.createdAt ?? null,
  };
}

/** GET /admin/users -> { users, page, pages, total } */
export async function getAdminUsers(params = {}) {
  const query = withoutEmpty(params);
  const data = USE_MOCK
    ? await (await getMockApi()).getAdminUsers(query)
    : (await api.get("/admin/users", { params: query })).data;
  return {
    users: (data?.users ?? []).map(normalizeAdminUser),
    page: num(data?.page) || 1,
    pages: num(data?.pages) || 1,
    total: num(data?.total),
  };
}

/** GET /admin/listings -> { listings, page, pages, total }  (sold ones included) */
export async function getAdminListings(params = {}) {
  const query = withoutEmpty(params);
  const data = USE_MOCK
    ? await (await getMockApi()).getAdminListings(query)
    : (await api.get("/admin/listings", { params: query })).data;
  return normalizeListingsResponse(data);
}
