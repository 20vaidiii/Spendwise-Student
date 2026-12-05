
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");

// ==========================================
// ADMIN AUTHENTICATION MIDDLEWARE
// ==========================================

const adminAuthMiddleware = async (req, res, next) => {
  try {
    // 1. Check JWT configuration
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT configuration is missing.",
      });
    }

    // 2. Get authorization header
    const authHeader = req.headers.authorization;

    if (
      typeof authHeader !== "string" ||
      !authHeader.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
    }

    // 3. Extract token
    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication token is missing.",
      });
    }

    // 4. Verify JWT
    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired admin token. Please login again.",
      });
    }

    // 5. Validate admin token payload
    if (
      !decoded ||
      decoded.role !== "admin" ||
      typeof decoded.adminId !== "string" ||
      decoded.userId ||
      !mongoose.Types.ObjectId.isValid(decoded.adminId) ||
      !Number.isInteger(decoded.tokenVersion) ||
      decoded.tokenVersion < 0
    ) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied.",
      });
    }

    // 6. Fetch admin from MongoDB
    const admin = await Admin.findById(decoded.adminId).select(
      "role tokenVersion"
    );

    if (!admin || admin.role !== "admin") {
      return res.status(401).json({
        success: false,
        message: "Admin account not found. Please login again.",
      });
    }

    // 7. Validate token version
    if (
      decoded.tokenVersion !== Number(admin.tokenVersion ?? 0)
    ) {
      return res.status(401).json({
        success: false,
        message: "Admin session expired. Please login again.",
      });
    }

    // 8. Attach authenticated admin ID
    req.adminId = admin._id;

    // 9. Continue to protected route
    return next();

  } catch (error) {
    console.error("Admin authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to authenticate admin.",
    });
  }
};

module.exports = adminAuthMiddleware;
