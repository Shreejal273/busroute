const express = require("express");
const pool = require("../config/database");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

/*
|--------------------------------------------------------------------------
| GET ACTIVE TRIPS FOR ADMIN LIVE TRACKING
|--------------------------------------------------------------------------
|
| GET /api/admin/tracking/trips
|
| Returns trips whose operation status is "in_progress",
| including the latest GPS location for each assignment.
|
|--------------------------------------------------------------------------
*/

router.get("/trips", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        da.assignment_id,
        da.schedule_id,

        dto.operation_id,
        dto.status AS trip_status,
        dto.started_at,
        dto.completed_at,

        s.travel_date,
        s.departure_time,
        s.arrival_time,
        s.status AS schedule_status,

        b.bus_id,
        b.bus_number,
        b.bus_type,
        b.operator_name,

        r.route_id,
        r.origin,
        r.destination,

        u.user_id AS driver_id,
        COALESCE(
          NULLIF(
            TRIM(CONCAT_WS(' ', u.first_name, u.last_name)),
            ''
          ),
          u.username,
          'Driver'
        ) AS driver_name,
        u.mobile AS driver_mobile,

        latest_location.location_id,
        latest_location.latitude,
        latest_location.longitude,
        latest_location.accuracy,
        latest_location.recorded_at AS last_location_update

      FROM driver_assignments da

      INNER JOIN driver_trip_operations dto
        ON dto.assignment_id = da.assignment_id

      INNER JOIN schedules s
        ON s.schedule_id = da.schedule_id

      INNER JOIN buses b
        ON b.bus_id = s.bus_id

      INNER JOIN routes r
        ON r.route_id = s.route_id

      LEFT JOIN users u
        ON u.user_id = da.driver_id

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
      ) latest_location ON TRUE

      WHERE dto.status = 'in_progress'
        AND da.status = 'active'

      ORDER BY dto.started_at DESC
    `);

    return res.status(200).json({
      trips: result.rows,
      count: result.rows.length,
    });
  } catch (error) {
    console.error("Get admin active trips error:", error);

    return res.status(500).json({
      message: "Failed to retrieve active trips.",
    });
  }
});

module.exports = router;
