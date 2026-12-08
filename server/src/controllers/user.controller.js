// Temporary aliases for /api/users/me until the frontend moves to /api/profile/me.
export {
  getMyProfile as getMe,
  updateMyProfile as updateMe,
} from "./profile.controller.js";
