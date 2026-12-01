import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import ApiError from "../utils/ApiError.js";
import { validateRegister } from "../utils/validate.js";

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

export const toPublicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  faculty: u.faculty,
  avatar: u.avatar,
  bio: u.bio,
});

export const register = async (req, res) => {
  const { name, email, password } = req.body ?? {};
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
  res.status(201).json({ token: signToken(user._id), user: toPublicUser(user) });
};

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password)
    throw new ApiError(400, "Email and password are required.");

  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new ApiError(401, "Incorrect email or password.");

  res.json({ token: signToken(user._id), user: toPublicUser(user) });
};

export const me = (req, res) => res.json({ user: toPublicUser(req.user) });