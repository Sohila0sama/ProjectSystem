export const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || "Server error";

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  }
  if (err.name === "CastError") {
    status = 400;
    message = "Invalid id.";
  }
  if (err.code === 11000) {
    status = 409;
    message = err.keyPattern?.email ? "This email is already registered." : "This record already exists.";
  }
  if (err.name === "MulterError") {
  status = 400;
  message =
    err.code === "LIMIT_FILE_SIZE"
      ? "Image is too large (max 5MB)."
      : err.message;
  }
  res.status(status).json({ message });
};