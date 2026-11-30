import ApiError from "../utils/ApiError.js";

const fileUrl = (req, file) => {
  const base =
    process.env.SERVER_URL ?? req.protocol + "://" + req.get("host");
  return base + "/uploads/" + file.filename;
};

export const uploadOne = (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "No image uploaded. Send it in the 'image' field.");
  }
  res.status(201).json({ url: fileUrl(req, req.file) });
};

export const uploadMany = (req, res) => {
  if (!req.files?.length) {
    throw new ApiError(400, "No images uploaded. Send them in the 'images' field.");
  }
  res.status(201).json({ urls: req.files.map((f) => fileUrl(req, f)) });
};