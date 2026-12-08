import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import ApiError from "../utils/ApiError.js";
import { validateRegister } from "../utils/validate.js";
import { getOrCreateProfile, toPublicUser } from "../utils/profile.js";

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

export { toPublicUser };

export const register = async (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (![name, email, password].every((v) => typeof v === "string"))
    throw new ApiError(400, "Name, email and password are required.");
  const error = validateRegister({ name, email, password });
  if (error) throw new ApiError(400, error);

  const cleanEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: cleanEmail }))
    throw new ApiError(409, "This email is already registered.");

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: cleanEmail,
    password: hashed,
  });
  const profile = await getOrCreateProfile(user._id);
  res.status(201).json({ token: signToken(user._id), user: toPublicUser(user, profile) });
};

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || typeof password !== "string" || !password)
    throw new ApiError(400, "Email and password are required.");

  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new ApiError(401, "Incorrect email or password.");

  const profile = await getOrCreateProfile(user._id);
  res.json({ token: signToken(user._id), user: toPublicUser(user, profile) });
};

export const me = async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  res.json({ user: toPublicUser(req.user, profile) });
};
