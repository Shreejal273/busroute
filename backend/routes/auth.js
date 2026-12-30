const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const validatePassword = (password) => {
  if (password.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Password must not exceed 72 bytes.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }

  if (!/[@$!*?&#]/.test(password)) {
    return "Password must contain at least one special character.";
  }

  return null;
};

router.post("/register", async (req, res) => {
  try {
    const { first_name, last_name, email, username, mobile, password } =
      req.body;

    const firstName = String(first_name || "").trim();
    const lastName = String(last_name || "").trim();
    const userEmail = String(email || "")
      .trim()
      .toLowerCase();
    const userUsername = String(username || "").trim();
    const userMobile = String(mobile || "").trim();
    const userPassword = String(password || "");

    if (
      !firstName ||
      !lastName ||
      !userEmail ||
      !userUsername ||
      !userMobile ||
      !userPassword
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (!/^[a-zA-Z\s]+$/.test(firstName)) {
      return res.status(400).json({
        message: "First name can only contain letters and spaces.",
      });
    }

    if (!/^[a-zA-Z\s]+$/.test(lastName)) {
      return res.status(400).json({
        message: "Last name can only contain letters and spaces.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(userEmail)) {
      return res.status(400).json({
        message: "Enter a valid email address.",
      });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(userUsername)) {
      return res.status(400).json({
        message: "Username can only contain letters, numbers and underscore.",
      });
    }

    if (userUsername.length < 3) {
      return res.status(400).json({
        message: "Username must be at least 3 characters.",
      });
    }

    if (!/^(98|97|96)[0-9]{8}$/.test(userMobile)) {
      return res.status(400).json({
        message:
          "Enter a valid 10-digit Nepal mobile number starting with 96, 97 or 98.",
      });
    }

    const passwordError = validatePassword(userPassword);

    if (passwordError) {
      return res.status(400).json({
        message: passwordError,
      });
    }

    const existingUser = await pool.query(
      `
      SELECT user_id
      FROM users
      WHERE username = $1
      `,
      [userUsername],
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        message: "Username already exists",
      });
    }

    const existingMobile = await pool.query(
      `
      SELECT user_id
      FROM users
      WHERE mobile = $1
      `,
      [userMobile],
    );

    if (existingMobile.rows.length > 0) {
      return res.status(400).json({
        message: "Mobile number already registered",
      });
    }

    const existingEmail = await pool.query(
      `
      SELECT user_id
      FROM users
      WHERE LOWER(email) = LOWER($1)
      `,
      [userEmail],
    );

    if (existingEmail.rows.length > 0) {
      return res.status(400).json({
        message: "Email address already registered",
      });
    }

    const passwordHash = await bcrypt.hash(userPassword, 10);

    const result = await pool.query(
      `
      INSERT INTO users
      (
        first_name,
        last_name,
        email,
        username,
        mobile,
        password_hash,
        role,
        account_status
      )
      VALUES
      (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        'passenger',
        'active'
      )
      RETURNING
        user_id,
        first_name,
        last_name,
        email,
        username,
        mobile,
        role,
        account_status
      `,
      [firstName, lastName, userEmail, userUsername, userMobile, passwordHash],
    );

    return res.status(201).json({
      message: "Registration successful",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Registration failed",
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const userUsername = String(username || "").trim();
    const userPassword = String(password || "");

    if (!userUsername || !userPassword) {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const result = await pool.query(
      `
      SELECT
        user_id,
        first_name,
        last_name,
        email,
        username,
        mobile,
        password_hash,
        role,
        account_status
      FROM users
      WHERE username = $1
      `,
      [userUsername],
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      userPassword,
      user.password_hash,
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    if (user.account_status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive. Please contact the administrator.",
      });
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        username: user.username,
        role: user.role,
      },
      "busroute_secret_key",
      {
        expiresIn: "1d",
      },
    );

    delete user.password_hash;

    return res.json({
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
});

router.patch("/profile", authMiddleware, async (req, res) => {
  try {
    const { first_name, last_name, email, mobile } = req.body;

    const firstName = String(first_name || "").trim();
    const lastName = String(last_name || "").trim();
    const userEmail = String(email || "")
      .trim()
      .toLowerCase();
    const userMobile = String(mobile || "").trim();

    if (!firstName || !lastName || !userEmail || !userMobile) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (!/^[a-zA-Z\s]+$/.test(firstName)) {
      return res.status(400).json({
        message: "First name can only contain letters and spaces.",
      });
    }

    if (!/^[a-zA-Z\s]+$/.test(lastName)) {
      return res.status(400).json({
        message: "Last name can only contain letters and spaces.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(userEmail)) {
      return res.status(400).json({
        message: "Enter a valid email address.",
      });
    }

    if (!/^(98|97|96)[0-9]{8}$/.test(userMobile)) {
      return res.status(400).json({
        message:
          "Enter a valid 10-digit Nepal mobile number starting with 96, 97 or 98.",
      });
    }

    const existingEmail = await pool.query(
      `
      SELECT user_id
      FROM users
      WHERE LOWER(email) = LOWER($1)
        AND user_id != $2
      `,
      [userEmail, req.user.user_id],
    );

    if (existingEmail.rows.length > 0) {
      return res.status(400).json({
        message: "Email address already registered.",
      });
    }

    const existingMobile = await pool.query(
      `
      SELECT user_id
      FROM users
      WHERE mobile = $1
        AND user_id != $2
      `,
      [userMobile, req.user.user_id],
    );

    if (existingMobile.rows.length > 0) {
      return res.status(400).json({
        message: "Mobile number already registered.",
      });
    }

    const result = await pool.query(
      `
      UPDATE users
      SET
        first_name = $1,
        last_name = $2,
        email = $3,
        mobile = $4
      WHERE user_id = $5
      RETURNING
        user_id,
        first_name,
        last_name,
        email,
        username,
        mobile,
        role,
        account_status
      `,
      [firstName, lastName, userEmail, userMobile, req.user.user_id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Account not found.",
      });
    }

    return res.json({
      message: "Profile updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Profile update error:", error);

    return res.status(500).json({
      message: "Failed to update profile.",
    });
  }
});

router.patch("/password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    const oldPassword = String(currentPassword || "");
    const updatedPassword = String(newPassword || "");
    const confirmation = String(confirmPassword || "");

    if (!oldPassword || !updatedPassword || !confirmation) {
      return res.status(400).json({
        message: "All password fields are required.",
      });
    }

    if (updatedPassword !== confirmation) {
      return res.status(400).json({
        message: "New passwords do not match.",
      });
    }

    const passwordError = validatePassword(updatedPassword);

    if (passwordError) {
      return res.status(400).json({
        message: passwordError,
      });
    }

    const result = await pool.query(
      `
      SELECT password_hash
      FROM users
      WHERE user_id = $1
      `,
      [req.user.user_id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Account not found.",
      });
    }

    const passwordMatch = await bcrypt.compare(
      oldPassword,
      result.rows[0].password_hash,
    );

    if (!passwordMatch) {
      return res.status(400).json({
        message: "Current password is incorrect.",
      });
    }

    if (oldPassword === updatedPassword) {
      return res.status(400).json({
        message: "New password must be different from your current password.",
      });
    }

    const passwordHash = await bcrypt.hash(updatedPassword, 10);

    const updateResult = await pool.query(
      `
      UPDATE users
      SET password_hash = $1
      WHERE user_id = $2
        AND password_hash = $3
      RETURNING user_id
      `,
      [passwordHash, req.user.user_id, result.rows[0].password_hash],
    );

    if (updateResult.rows.length === 0) {
      return res.status(409).json({
        message: "Password has already changed. Please try again.",
      });
    }

    return res.json({
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Password change error:", error);

    return res.status(500).json({
      message: "Failed to change password.",
    });
  }
});

module.exports = router;
