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

router.get("/trips/:scheduleId", async (req, res) => {
  try {
    const scheduleId = Number(req.params.scheduleId);

    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const scheduleResult = await pool.query(
      `
      SELECT
        da.assignment_id,

        s.schedule_id,
        s.travel_date,
        s.departure_time,
        s.arrival_time,
        s.fare,
        s.status AS schedule_status,

        b.bus_id,
        b.bus_number,
        b.bus_type,
        b.operator_name,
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

      WHERE da.schedule_id = $1
        AND da.driver_id = $2
        AND da.status = 'active'

      LIMIT 1
      `,
      [scheduleId, req.user.user_id],
    );

    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({
        message: "Assigned trip not found.",
      });
    }

    const schedule = scheduleResult.rows[0];

    const operationResult = await pool.query(
      `
      SELECT
        operation_id,
        assignment_id,
        status,
        started_at,
        completed_at
      FROM driver_trip_operations
      WHERE assignment_id = $1
      LIMIT 1
      `,
      [schedule.assignment_id],
    );

    const operation = operationResult.rows[0] || null;

    const stopsResult = await pool.query(
      `
      SELECT
        stop_id,
        schedule_id,
        stop_type,
        stop_name,
        address,
        stop_time,
        sort_order

      FROM schedule_stops

      WHERE schedule_id = $1

      ORDER BY
        sort_order ASC,
        stop_type ASC,
        stop_id ASC
      `,
      [scheduleId],
    );

    const passengersResult = await pool.query(
      `
      SELECT
        b.booking_id,
        bl.booking_leg_id,
        bl.leg_type,

        bs.seat_number,

        COALESCE(
          NULLIF(TRIM(b.passenger_name), ''),
          NULLIF(
            TRIM(
              CONCAT_WS(
                ' ',
                u.first_name,
                u.last_name
              )
            ),
            ''
          ),
          u.username,
          'Passenger'
        ) AS passenger_name,

        COALESCE(
          NULLIF(TRIM(b.passenger_mobile), ''),
          u.mobile
        ) AS passenger_mobile,

        b.passenger_email,

        b.booking_status,
        b.payment_status,

        bl.pickup_stop_id,
        bl.pickup_point,
        bl.pickup_time,

        bl.dropoff_stop_id,
        bl.dropoff_point,
        bl.dropoff_time,

        bl.fare

      FROM booking_legs bl

      INNER JOIN bookings b
        ON bl.booking_id = b.booking_id

      INNER JOIN booking_seats bs
        ON bl.booking_leg_id = bs.booking_leg_id

      LEFT JOIN users u
        ON b.user_id = u.user_id

      WHERE bl.schedule_id = $1
        AND b.booking_status = 'confirmed'

      ORDER BY
        bs.seat_number::integer ASC,
        bl.booking_leg_id ASC
      `,
      [scheduleId],
    );

    const passengers = passengersResult.rows.map((passenger) => ({
      booking_id: Number(passenger.booking_id),
      booking_leg_id: Number(passenger.booking_leg_id),
      leg_type: passenger.leg_type,

      seat_number: Number(passenger.seat_number),

      passenger_name: passenger.passenger_name || "Passenger",
      passenger_mobile: passenger.passenger_mobile || "",
      passenger_email: passenger.passenger_email || "",

      booking_status: passenger.booking_status,
      payment_status: passenger.payment_status,

      pickup_stop_id: passenger.pickup_stop_id
        ? Number(passenger.pickup_stop_id)
        : null,
      pickup_point: passenger.pickup_point || "",
      pickup_time: passenger.pickup_time || null,

      dropoff_stop_id: passenger.dropoff_stop_id
        ? Number(passenger.dropoff_stop_id)
        : null,
      dropoff_point: passenger.dropoff_point || "",
      dropoff_time: passenger.dropoff_time || null,

      fare: Number(passenger.fare || 0),
    }));

    const stops = stopsResult.rows.map((stop) => ({
      stop_id: Number(stop.stop_id),
      schedule_id: Number(stop.schedule_id),
      stop_type: stop.stop_type,
      stop_name: stop.stop_name || "",
      address: stop.address || "",
      stop_time: stop.stop_time || null,
      sort_order: Number(stop.sort_order || 0),
    }));

    return res.json({
      schedule,
      stops,
      passengers,
      passengerCount: passengers.length,
      operation,
    });
  } catch (error) {
    console.error("Get driver trip details error:", error);

    return res.status(500).json({
      message: "Failed to fetch trip details.",
    });
  }
});

module.exports = router;
