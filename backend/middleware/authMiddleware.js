const jwt = require("jsonwebtoken");
const pool = require("../config/database");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. Please login first.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Access denied. Token missing.",
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(token, "busroute_secret_key");
    } catch (error) {
      return res.status(401).json({
        message: "Invalid or expired token.",
      });
    }

    if (!decoded.user_id) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const result = await pool.query(
      `SELECT user_id, role, account_status
       FROM users
       WHERE user_id = $1`,
      [decoded.user_id],
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Account not found. Please login again.",
      });
    }

    const user = result.rows[0];

    if (user.account_status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive. Please contact the administrator.",
      });
    }

    req.user = {
      ...decoded,
      user_id: user.user_id,
      role: user.role,
      account_status: user.account_status,
    };

    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      message: "Authentication failed due to a server error.",
    });
  }
};

module.exports = authMiddleware;
