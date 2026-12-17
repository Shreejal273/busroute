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

// Save the driver's latest GPS location.
router.post("/trips/:scheduleId/location", async (req, res) => {
  try {
    const scheduleId = Number(req.params.scheduleId);
    const { latitude, longitude, accuracy } = req.body;

    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    const gpsAccuracy =
      accuracy === undefined || accuracy === null ? null : Number(accuracy);

    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        message: "Invalid GPS coordinates.",
      });
    }

    if (
      gpsAccuracy !== null &&
      (!Number.isFinite(gpsAccuracy) || gpsAccuracy < 0)
    ) {
      return res.status(400).json({
        message: "Invalid GPS accuracy.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        da.assignment_id,
        dto.status AS operation_status
      FROM driver_assignments da
      INNER JOIN driver_trip_operations dto
        ON dto.assignment_id = da.assignment_id
      WHERE da.schedule_id = $1
        AND da.driver_id = $2
        AND da.status = 'active'
      LIMIT 1
      `,
      [scheduleId, req.user.user_id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Active trip assignment not found.",
      });
    }

    const assignment = result.rows[0];

    if (assignment.operation_status !== "in_progress") {
      return res.status(409).json({
        message: "GPS updates are only allowed during an active trip.",
      });
    }

    const locationResult = await pool.query(
      `
      INSERT INTO driver_trip_locations (
        assignment_id,
        latitude,
        longitude,
        accuracy,
        recorded_at
      )
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
      RETURNING
        location_id,
        assignment_id,
        latitude,
        longitude,
        accuracy,
        recorded_at
      `,
      [assignment.assignment_id, lat, lng, gpsAccuracy],
    );

    return res.status(201).json({
      message: "Location updated successfully.",
      location: locationResult.rows[0],
    });
  } catch (error) {
    console.error("Save driver location error:", error);

    return res.status(500).json({
      message: "Failed to update driver location.",
    });
  }
});

// Get the latest GPS location for the driver's own trip.
router.get("/trips/:scheduleId/location", async (req, res) => {
  try {
    const scheduleId = Number(req.params.scheduleId);

    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        dtl.location_id,
        dtl.latitude,
        dtl.longitude,
        dtl.accuracy,
        dtl.recorded_at
      FROM driver_assignments da
      INNER JOIN driver_trip_locations dtl
        ON dtl.assignment_id = da.assignment_id
      WHERE da.schedule_id = $1
        AND da.driver_id = $2
      ORDER BY dtl.recorded_at DESC
      LIMIT 1
      `,
      [scheduleId, req.user.user_id],
    );

    return res.status(200).json({
      location: result.rows[0] || null,
    });
  } catch (error) {
    console.error("Get driver location error:", error);

    return res.status(500).json({
      message: "Failed to retrieve driver location.",
    });
  }
});

module.exports = router;
