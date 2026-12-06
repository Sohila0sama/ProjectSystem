import ApiError from "../utils/ApiError.js";
import Profile from "../../models/Profile.js";
import { validateProfile } from "../utils/validate.js";
import { toPublicUser } from "./auth.controller.js";

export const getMe = async (req, res) => {
  const profile = await Profile.findOne({ user: req.user._id });
  res.json({ user: toPublicUser(req.user, profile) });
};

export const updateMe = async (req, res) => {
  const { name, phone, faculty, bio, avatar } = req.body ?? {};

  const error = validateProfile({ name, phone, faculty });
  if (error) throw new ApiError(400, error);

  const user = req.user;
  user.name = name.trim();
  await user.save();

  const profileData = {
    phone: phone.trim(),
    faculty: faculty.trim(),
  };
  if (typeof bio === "string") profileData.bio = bio.trim().slice(0, 300);
  if (typeof avatar === "string") profileData.avatar = avatar;

  const profile = await Profile.findOneAndUpdate(
    { user: user._id },
    { $set: profileData, $setOnInsert: { user: user._id } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.json({ user: toPublicUser(user, profile) });
};
