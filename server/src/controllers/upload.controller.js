import ApiError from "../utils/ApiError.js";
import { uploadBuffer } from "../config/cloudinary.js";

// POST /api/upload          field "image"   -> { url }
export const uploadOne = async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "No image uploaded. Send it in the 'image' field.");
  }
  const url = await uploadBuffer(req.file.buffer);
  res.status(201).json({ url });
};

// POST /api/upload/multiple  field "images" -> { urls }
export const uploadMany = async (req, res) => {
  if (!req.files?.length) {
    throw new ApiError(400, "No images uploaded. Send them in the 'images' field.");
  }
  const urls = await Promise.all(req.files.map((file) => uploadBuffer(file.buffer)));
  res.status(201).json({ urls });
};
