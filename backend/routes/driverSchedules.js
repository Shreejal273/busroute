const express = require("express");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.use((req, res, next) => {
  if (!req.user || req.user.role !== "driver") {
    return res.status(403).json({
      message: "Driver access required.",
    });
  }

  next();
});

const scheduleSelect = `
  SELECT
    da.assignment_id,
    da.schedule_id,
    da.assigned_at,
    COALESCE(dto.status, 'not_started') AS operation_status,
    TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
    s.departure_time,
    s.arrival_time,
    s.fare,
    s.status AS schedule_status,
    b.bus_id,
    b.bus_number,
    b.bus_type,
    b.total_seats,
    r.route_id,
    r.origin,
    r.destination
  FROM driver_assignments da
  INNER JOIN schedules s
    ON da.schedule_id = s.schedule_id
  INNER JOIN buses b
    ON s.bus_id = b.bus_id
  INNER JOIN routes r
    ON s.route_id = r.route_id
  LEFT JOIN driver_trip_operations dto
    ON dto.assignment_id = da.assignment_id
`;

router.get("/schedules", async (req, res) => {
  try {
    const result = await pool.query(
      scheduleSelect +
        `
      WHERE da.driver_id = $1
        AND da.status = 'active'
      ORDER BY
        s.travel_date ASC,
        s.departure_time ASC,
        da.assignment_id ASC
      `,
      [req.user.user_id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("Get driver schedules error:", error);

    return res.status(500).json({
      message: "Failed to fetch assigned schedules.",
    });
  }
});

router.get("/schedules/:scheduleId", async (req, res) => {
  try {
    const { scheduleId } = req.params;

    if (!Number.isInteger(Number(scheduleId)) || Number(scheduleId) <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const result = await pool.query(
      scheduleSelect +
        `
      WHERE da.schedule_id = $1
        AND da.driver_id = $2
        AND da.status = 'active'
      LIMIT 1
      `,
      [Number(scheduleId), req.user.user_id],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: "Assigned schedule not found.",
      });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Get driver schedule details error:", error);

    return res.status(500).json({
      message: "Failed to fetch schedule details.",
    });
  }
});

router.get("/profile", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        u.first_name,
        u.last_name,
        u.username,
        u.email,
        u.mobile,
        dp.license_number,
        TO_CHAR(
          dp.license_expiry,
          'YYYY-MM-DD'
        ) AS license_expiry,
        dp.employment_status
      FROM users u
      LEFT JOIN driver_profiles dp
        ON dp.user_id = u.user_id
      WHERE u.user_id = $1
        AND u.role = 'driver'
      `,
      [req.user.user_id],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Driver profile error:", error);

    return res.status(500).json({
      message: "Failed to load profile.",
    });
  }
});

module.exports = router;
