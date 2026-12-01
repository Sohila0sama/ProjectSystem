import ApiError from "../utils/ApiError.js";
import { validateProfile } from "../utils/validate.js";
import { toPublicUser } from "./auth.controller.js";

export const getMe = (req, res) => {
  res.json({ user: toPublicUser(req.user) });
};

export const updateMe = async (req, res) => {
  const { name, phone, faculty, bio, avatar } = req.body ?? {};

  const error = validateProfile({ name, phone, faculty });
  if (error) throw new ApiError(400, error);

  const user = req.user;
  user.name = name.trim();
  user.phone = phone.trim();
  user.faculty = faculty.trim();
  if (typeof bio === "string") user.bio = bio.trim().slice(0, 300);
  if (typeof avatar === "string") user.avatar = avatar;

  await user.save();
  res.json({ user: toPublicUser(user) });
};