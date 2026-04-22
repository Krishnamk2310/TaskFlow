const errorHandler = (err, req, res, _next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message || err);

  
  if (err.code === "23505") {
    return res.status(409).json({
      status: "error",
      message: "A record with this value already exists.",
      field: err.detail,
    });
  }

  
  if (err.code === "23503") {
    return res.status(400).json({
      status: "error",
      message: "Referenced resource does not exist.",
    });
  }

  
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({ status: "error", message: err.message });
  }

  
  if (err.message && err.message.includes("CORS")) {
    return res.status(403).json({ status: "error", message: err.message });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    status: "error",
    message:
      statusCode === 500 && process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;
