import Profile from "../../models/Profile.js";

export const getOrCreateProfile = async (userId) => {
  const existing = await Profile.findOne({ user: userId });
  if (existing) return existing;
  try {
    return await Profile.create({ user: userId });
  } catch (err) {
    // another request created it at the same moment
    if (err.code === 11000) return Profile.findOne({ user: userId });
    throw err;
  }
};

export const toPublicUser = (user, profile) => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: profile?.phone ?? "",
  faculty: profile?.faculty ?? "",
  avatar: profile?.avatar ?? "",
  bio: profile?.bio ?? "",
});
