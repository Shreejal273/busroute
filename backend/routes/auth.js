const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");

const router = express.Router();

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

    if (userPassword.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters.",
      });
    }

    if (!/[A-Z]/.test(userPassword)) {
      return res.status(400).json({
        message: "Password must contain at least one uppercase letter.",
      });
    }

    if (!/[a-z]/.test(userPassword)) {
      return res.status(400).json({
        message: "Password must contain at least one lowercase letter.",
      });
    }

    if (!/[0-9]/.test(userPassword)) {
      return res.status(400).json({
        message: "Password must contain at least one number.",
      });
    }

    if (!/[@$!%*?&#]/.test(userPassword)) {
      return res.status(400).json({
        message: "Password must contain at least one special character.",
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
        role
      )
      VALUES
      (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        'passenger'
      )
      RETURNING
        user_id,
        first_name,
        last_name,
        email,
        username,
        mobile,
        role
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
        role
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

module.exports = router;
