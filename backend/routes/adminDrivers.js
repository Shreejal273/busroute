const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.username,
        u.email,
        u.mobile,
        u.role,
        u.created_at,
        dp.driver_profile_id,
        dp.license_number,
        dp.license_expiry,
        dp.employment_status,
        dp.created_at AS profile_created_at,
        dp.updated_at AS profile_updated_at
      FROM users u
      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id
      WHERE u.role = 'driver'
      ORDER BY u.user_id DESC
    `);

    return res.json(result.rows);
  } catch (error) {
    console.error("Get drivers error:", error);

    return res.status(500).json({
      message: "Failed to fetch drivers.",
    });
  }
});

router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      first_name,
      last_name,
      username,
      email,
      mobile,
      password,
      license_number,
      license_expiry,
    } = req.body;

    if (!first_name || !first_name.trim()) {
      return res.status(400).json({
        message: "First name is required.",
      });
    }

    if (!last_name || !last_name.trim()) {
      return res.status(400).json({
        message: "Last name is required.",
      });
    }

    if (!username || !username.trim()) {
      return res.status(400).json({
        message: "Username is required.",
      });
    }

    if (!mobile || !mobile.trim()) {
      return res.status(400).json({
        message: "Mobile number is required.",
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters.",
      });
    }

    if (!license_number || !license_number.trim()) {
      return res.status(400).json({
        message: "License number is required.",
      });
    }

    if (!license_expiry) {
      return res.status(400).json({
        message: "License expiry date is required.",
      });
    }

    const cleanFirstName = first_name.trim();
    const cleanLastName = last_name.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email ? email.trim() : null;
    const cleanMobile = mobile.trim();
    const cleanLicenseNumber = license_number.trim();

    const duplicateUserResult = await client.query(
      `
      SELECT
        user_id,
        username,
        mobile,
        email
      FROM users
      WHERE LOWER(username) = LOWER($1::text)
         OR mobile = $2::text
         OR (
           $3::text IS NOT NULL
           AND email IS NOT NULL
           AND LOWER(email) = LOWER($3::text)
         )
      `,
      [cleanUsername, cleanMobile, cleanEmail],
    );

    if (duplicateUserResult.rows.length > 0) {
      const existingUser = duplicateUserResult.rows[0];

      if (
        existingUser.username &&
        existingUser.username.toLowerCase() === cleanUsername.toLowerCase()
      ) {
        return res.status(409).json({
          message: "Username is already in use.",
        });
      }

      if (existingUser.mobile === cleanMobile) {
        return res.status(409).json({
          message: "Mobile number is already in use.",
        });
      }

      if (
        cleanEmail &&
        existingUser.email &&
        existingUser.email.toLowerCase() === cleanEmail.toLowerCase()
      ) {
        return res.status(409).json({
          message: "Email is already in use.",
        });
      }
    }

    const duplicateLicenseResult = await client.query(
      `
      SELECT driver_profile_id
      FROM driver_profiles
      WHERE LOWER(license_number) = LOWER($1::text)
      `,
      [cleanLicenseNumber],
    );

    if (duplicateLicenseResult.rows.length > 0) {
      return res.status(409).json({
        message: "License number is already in use.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await client.query("BEGIN");

    const userResult = await client.query(
      `
      INSERT INTO users (
        first_name,
        last_name,
        username,
        email,
        mobile,
        password_hash,
        role
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'driver')
      RETURNING
        user_id,
        first_name,
        last_name,
        username,
        email,
        mobile,
        role,
        created_at
      `,
      [
        cleanFirstName,
        cleanLastName,
        cleanUsername,
        cleanEmail,
        cleanMobile,
        passwordHash,
      ],
    );

    const driverUser = userResult.rows[0];

    const profileResult = await client.query(
      `
      INSERT INTO driver_profiles (
        user_id,
        license_number,
        license_expiry,
        employment_status
      )
      VALUES ($1, $2, $3, 'active')
      RETURNING
        driver_profile_id,
        user_id,
        license_number,
        license_expiry,
        employment_status,
        created_at,
        updated_at
      `,
      [driverUser.user_id, cleanLicenseNumber, license_expiry],
    );

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Driver created successfully.",
      driver: {
        ...driverUser,
        ...profileResult.rows[0],
      },
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Driver rollback error:", rollbackError);
    }

    console.error("Create driver error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A driver with the provided information already exists.",
      });
    }

    return res.status(500).json({
      message: "Failed to create driver.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
