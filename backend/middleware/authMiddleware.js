
const jwt = require("jsonwebtoken");

// ==================================
// STUDENT AUTHENTICATION MIDDLEWARE
// ==================================

const authMiddleware = (req, res, next) => {
  // Check JWT configuration
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: "JWT configuration is missing.",
    });
  }

  // Get authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. Please login first.",
    });
  }

  // Extract token
  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is missing.",
    });
  }

  try {
    // Verify JWT signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure token belongs to a student
    if (
      !decoded ||
      typeof decoded.userId !== "string" ||
      decoded.role === "admin" ||
      decoded.adminId
    ) {
      return res.status(403).json({
        success: false,
        message: "Student access denied.",
      });
    }

    // Validate MongoDB ObjectId format
    if (!/^[a-fA-F0-9]{24}$/.test(decoded.userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid student authentication ID.",
      });
    }

    // Store authenticated student ID
    req.userId = decoded.userId;

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please login again.",
    });
  }
};

module.exports = authMiddleware;
