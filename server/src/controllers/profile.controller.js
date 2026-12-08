import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../../models/User.js";
import Listing from "../../models/Listing.js";
import Review from "../../models/Review.js";
import ApiError from "../utils/ApiError.js";
import { validateProfile, validatePassword } from "../utils/validate.js";
import { getOrCreateProfile, toPublicUser } from "../utils/profile.js";

const isValidId = (id) => mongoose.isValidObjectId(id);

export const getMyProfile = async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  res.json({ user: toPublicUser(req.user, profile) });
};

export const updateMyProfile = async (req, res) => {
  const { name, phone, faculty, bio, avatar } = req.body ?? {};
  const error = validateProfile({ name, phone, faculty });
  if (error) throw new ApiError(400, error);

  const user = req.user;
  user.name = String(name).trim();
  await user.save();

  const profile = await getOrCreateProfile(user._id);
  profile.phone = String(phone).trim();
  profile.faculty = String(faculty).trim();
  if (typeof bio === "string") profile.bio = bio.trim().slice(0, 300);
  if (typeof avatar === "string") profile.avatar = avatar;
  await profile.save();

  res.json({ user: toPublicUser(user, profile) });
};

export const getPublicProfile = async (req, res) => {
  const { userId } = req.params;
  if (!isValidId(userId)) throw new ApiError(400, "Invalid user id.");

  const user = await User.findById(userId).select("name role createdAt");
  if (!user) throw new ApiError(404, "User not found.");

  const profile = await getOrCreateProfile(user._id);
  const listings = await Listing.find({ seller: user._id }).select("_id");
  const listingIds = listings.map((l) => l._id);

  let ratingAvg = 0;
  if (listingIds.length > 0) {
    const [stats] = await Review.aggregate([
      { $match: { listing: { $in: listingIds } } },
      { $group: { _id: null, avg: { $avg: "$rating" } } },
    ]);
    ratingAvg = stats?.avg ? Math.round(stats.avg * 10) / 10 : 0;
  }

  res.json({
    id: user._id,
    name: user.name,
    faculty: profile.faculty || "",
    bio: profile.bio || "",
    avatar: profile.avatar || "",
    phone: profile.phone || "",
    memberSince: user.createdAt,
    listingsCount: listings.length,
    ratingAvg,
  });
};

export const changeMyPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current password and new password are required.");
  }

  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, "User not found.");

  const ok = await bcrypt.compare(String(currentPassword), user.password);
  if (!ok) throw new ApiError(401, "Current password is incorrect.");

  const passwordError = validatePassword(newPassword);
  if (passwordError) throw new ApiError(400, passwordError);

  const same = await bcrypt.compare(String(newPassword), user.password);
  if (same) throw new ApiError(400, "New password must be different from current password.");

  user.password = await bcrypt.hash(String(newPassword), 10);
  await user.save();
  res.json({ message: "Password updated successfully." });
};
