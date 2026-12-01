// The team lead's plan calls the API helper "client.js" with a request() function.
// Everything lives in api.js (axios); this file only gives it that name, so both
//   import api from "../api/api"   and   import { request } from "../api/client"
// work, and both add the token automatically.

import api from "./api";

export { default, getErrorMessage } from "./api";

/**
 * request("/auth/login", { method: "POST", body: { email, password } })  ->  response JSON
 *
 * - paths may start with "/api" or not:  "/api/users/me" and "/users/me" are the same
 * - adds  Authorization: Bearer <token>  automatically
 * - throws on failure: show getErrorMessage(err)
 */
export async function request(path, { method = "GET", body, params, headers } = {}) {
  const { data } = await api.request({
    url: path.replace(/^\/api(?=\/|$)/, ""),
    method,
    data: body,
    params,
    headers,
  });
  return data;
}
