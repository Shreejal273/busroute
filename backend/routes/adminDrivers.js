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
        u.account_status,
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

    return res.status(200).json(result.rows);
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
        role,
        account_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'driver', 'active')
      RETURNING
        user_id,
        first_name,
        last_name,
        username,
        email,
        mobile,
        role,
        account_status,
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

router.put("/:userId", async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        message: "Invalid driver ID.",
      });
    }

    const {
      first_name,
      last_name,
      username,
      email,
      mobile,
      license_number,
      license_expiry,
    } = req.body;

    if (
      !first_name?.trim() ||
      !last_name?.trim() ||
      !username?.trim() ||
      !mobile?.trim() ||
      !license_number?.trim() ||
      !license_expiry
    ) {
      return res.status(400).json({
        message: "All required driver and license fields must be provided.",
      });
    }

    const cleanFirstName = first_name.trim();
    const cleanLastName = last_name.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email?.trim() || null;
    const cleanMobile = mobile.trim();
    const cleanLicenseNumber = license_number.trim();

    const driverResult = await client.query(
      `
      SELECT
        u.user_id,
        dp.driver_profile_id
      FROM users u
      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id
      WHERE u.user_id = $1
        AND u.role = 'driver'
      `,
      [userId],
    );

    if (driverResult.rows.length === 0) {
      return res.status(404).json({
        message: "Driver not found.",
      });
    }

    const profileId = driverResult.rows[0].driver_profile_id;

    const duplicateUserResult = await client.query(
      `
      SELECT
        user_id,
        username,
        mobile,
        email
      FROM users
      WHERE user_id <> $1
        AND (
          LOWER(username) = LOWER($2::text)
          OR mobile = $3::text
          OR (
            $4::text IS NOT NULL
            AND email IS NOT NULL
            AND LOWER(email) = LOWER($4::text)
          )
        )
      `,
      [userId, cleanUsername, cleanMobile, cleanEmail],
    );

    if (duplicateUserResult.rows.length > 0) {
      const duplicate = duplicateUserResult.rows[0];

      if (duplicate.username?.toLowerCase() === cleanUsername.toLowerCase()) {
        return res.status(409).json({
          message: "Username is already in use.",
        });
      }

      if (duplicate.mobile === cleanMobile) {
        return res.status(409).json({
          message: "Mobile number is already in use.",
        });
      }

      if (
        cleanEmail &&
        duplicate.email?.toLowerCase() === cleanEmail.toLowerCase()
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
        AND driver_profile_id <> $2
      `,
      [cleanLicenseNumber, profileId],
    );

    if (duplicateLicenseResult.rows.length > 0) {
      return res.status(409).json({
        message: "License number is already in use.",
      });
    }

    await client.query("BEGIN");

    await client.query(
      `
      UPDATE users
      SET
        first_name = $1,
        last_name = $2,
        username = $3,
        email = $4,
        mobile = $5
      WHERE user_id = $6
        AND role = 'driver'
      `,
      [
        cleanFirstName,
        cleanLastName,
        cleanUsername,
        cleanEmail,
        cleanMobile,
        userId,
      ],
    );

    await client.query(
      `
      UPDATE driver_profiles
      SET
        license_number = $1,
        license_expiry = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE driver_profile_id = $3
      `,
      [cleanLicenseNumber, license_expiry, profileId],
    );

    await client.query("COMMIT");

    const updatedResult = await pool.query(
      `
      SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.username,
        u.email,
        u.mobile,
        u.role,
        u.account_status,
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
      WHERE u.user_id = $1
      `,
      [userId],
    );

    return res.status(200).json({
      message: "Driver updated successfully.",
      driver: updatedResult.rows[0],
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Driver update rollback error:", rollbackError);
    }

    console.error("Update driver error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "The provided information is already in use.",
      });
    }

    return res.status(500).json({
      message: "Failed to update driver.",
    });
  } finally {
    client.release();
  }
});

router.patch("/:userId/status", async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = Number(req.params.userId);
    const { account_status } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        message: "Invalid driver ID.",
      });
    }

    if (!["active", "inactive"].includes(account_status)) {
      return res.status(400).json({
        message: "Account status must be active or inactive.",
      });
    }

    const driverResult = await client.query(
      `
      SELECT
        u.user_id,
        dp.driver_profile_id
      FROM users u
      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id
      WHERE u.user_id = $1
        AND u.role = 'driver'
      `,
      [userId],
    );

    if (driverResult.rows.length === 0) {
      return res.status(404).json({
        message: "Driver not found.",
      });
    }

    if (account_status === "inactive") {
      const activeTripResult = await client.query(
        `
        SELECT EXISTS (
          SELECT 1
          FROM driver_assignments da
          INNER JOIN driver_trip_operations dto
            ON dto.assignment_id = da.assignment_id
          WHERE da.driver_id = $1
            AND dto.status = 'in_progress'
        ) AS has_active_trip
        `,
        [userId],
      );

      if (activeTripResult.rows[0].has_active_trip) {
        return res.status(409).json({
          message:
            "This driver cannot be deactivated while a trip is in progress.",
        });
      }
    }

    await client.query("BEGIN");

    await client.query(
      `
      UPDATE users
      SET account_status = $1
      WHERE user_id = $2
        AND role = 'driver'
      `,
      [account_status, userId],
    );

    await client.query(
      `
      UPDATE driver_profiles
      SET
        employment_status = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2
      `,
      [account_status, userId],
    );

    await client.query("COMMIT");

    return res.status(200).json({
      message:
        account_status === "active"
          ? "Driver activated successfully."
          : "Driver deactivated successfully.",
      account_status,
      employment_status: account_status,
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Driver status rollback error:", rollbackError);
    }

    console.error("Update driver status error:", error);

    return res.status(500).json({
      message: "Failed to update driver status.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
