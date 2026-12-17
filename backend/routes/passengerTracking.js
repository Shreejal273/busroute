const express = require("express");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

// Get the latest GPS location for a passenger's confirmed booking.
router.get(
  "/bookings/:bookingId/schedules/:scheduleId/location",
  async (req, res) => {
    try {
      const bookingId = Number(req.params.bookingId);
      const scheduleId = Number(req.params.scheduleId);

      if (
        !Number.isInteger(bookingId) ||
        bookingId <= 0 ||
        !Number.isInteger(scheduleId) ||
        scheduleId <= 0
      ) {
        return res.status(400).json({
          message: "Invalid booking or schedule ID.",
        });
      }

      // 1. Verify that this booking belongs to the logged-in passenger,
      // is confirmed, and contains the requested schedule.
      const bookingResult = await pool.query(
        `
        SELECT
          b.booking_id,
          bl.schedule_id,
          bl.leg_type
        FROM bookings b
        INNER JOIN booking_legs bl
          ON bl.booking_id = b.booking_id
        WHERE b.booking_id = $1
          AND b.user_id = $2
          AND b.booking_status = 'confirmed'
          AND bl.schedule_id = $3
        LIMIT 1
        `,
        [bookingId, req.user.user_id, scheduleId],
      );

      if (bookingResult.rows.length === 0) {
        return res.status(403).json({
          message:
            "You are not authorized to track this booking, or the booking is not confirmed.",
        });
      }

      // 2. Find the active assignment and its latest GPS location.
      const trackingResult = await pool.query(
        `
        SELECT
          da.assignment_id,
          dto.status AS operation_status,
          latest.location_id,
          latest.latitude,
          latest.longitude,
          latest.accuracy,
          latest.recorded_at
        FROM driver_assignments da
        INNER JOIN driver_trip_operations dto
          ON dto.assignment_id = da.assignment_id
        LEFT JOIN LATERAL (
          SELECT
            dtl.location_id,
            dtl.latitude,
            dtl.longitude,
            dtl.accuracy,
            dtl.recorded_at
          FROM driver_trip_locations dtl
          WHERE dtl.assignment_id = da.assignment_id
          ORDER BY dtl.recorded_at DESC
          LIMIT 1
        ) latest ON TRUE
        WHERE da.schedule_id = $1
          AND da.status = 'active'
        ORDER BY da.assignment_id DESC
        LIMIT 1
        `,
        [scheduleId],
      );

      if (trackingResult.rows.length === 0) {
        return res.status(200).json({
          trackingStatus: "not_started",
          message: "The driver has not started this trip yet.",
          location: null,
        });
      }

      const trip = trackingResult.rows[0];

      if (trip.operation_status !== "in_progress") {
        return res.status(200).json({
          trackingStatus: trip.operation_status,
          message: "The trip is not currently in progress.",
          location: null,
        });
      }

      if (!trip.location_id) {
        return res.status(200).json({
          trackingStatus: "in_progress",
          message: "Waiting for the driver's first GPS location.",
          location: null,
        });
      }

      return res.status(200).json({
        trackingStatus: "in_progress",
        message: "Live bus location retrieved successfully.",
        location: {
          latitude: Number(trip.latitude),
          longitude: Number(trip.longitude),
          accuracy: trip.accuracy === null ? null : Number(trip.accuracy),
          recorded_at: trip.recorded_at,
        },
      });
    } catch (error) {
      console.error("Passenger tracking error:", error);

      return res.status(500).json({
        message: "Failed to retrieve bus location.",
      });
    }
  },
);

module.exports = router;
