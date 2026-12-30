const express = require("express");
const pool = require("../config/database");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { from, to, date } = req.query;

    if (!from || !to) {
      return res.status(400).json({
        message: "Origin and destination are required.",
      });
    }

    if (!date) {
      return res.status(400).json({
        message: "Travel date is required.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        s.schedule_id,
        s.bus_id,
        s.route_id,
        s.travel_date::text AS travel_date,
        s.departure_time,
        s.arrival_time,
        s.fare,
        s.status,
        b.bus_number,
        b.operator_name,
        b.bus_type,
        b.total_seats,
        b.facilities,
        r.origin,
        r.destination,
        COALESCE(
          (
            SELECT COUNT(*)
            FROM booking_seats bs
            JOIN booking_legs bl
              ON bs.booking_leg_id = bl.booking_leg_id
            JOIN bookings bk
              ON bl.booking_id = bk.booking_id
            WHERE bl.schedule_id = s.schedule_id
              AND bl.travel_date = s.travel_date
              AND bk.booking_status = 'confirmed'
          ),
          0
        ) AS booked_seats
      FROM schedules s
      JOIN buses b
        ON s.bus_id = b.bus_id
      JOIN routes r
        ON s.route_id = r.route_id
      WHERE LOWER(TRIM(r.origin)) = LOWER(TRIM($1))
        AND LOWER(TRIM(r.destination)) = LOWER(TRIM($2))
        AND s.travel_date = $3::date
        AND (
          s.status IS NULL
          OR LOWER(TRIM(s.status)) = 'scheduled'
        )
        AND NOT EXISTS (
          SELECT 1
          FROM driver_assignments da
          JOIN driver_trip_operations dto
            ON dto.assignment_id = da.assignment_id
          WHERE da.schedule_id = s.schedule_id
            AND LOWER(TRIM(COALESCE(dto.status, ''))) IN (
              'in_progress',
              'completed'
            )
        )
      ORDER BY s.departure_time ASC
      `,
      [from, to, date],
    );

    const buses = result.rows.map((row) => {
      const totalSeats = Number(row.total_seats) || 0;
      const bookedSeats = Number(row.booked_seats) || 0;
      const availableSeats = Math.max(totalSeats - bookedSeats, 0);

      return {
        schedule_id: Number(row.schedule_id),
        bus_id: Number(row.bus_id),
        route_id: Number(row.route_id),
        travel_date: row.travel_date,
        departure_time: row.departure_time,
        arrival_time: row.arrival_time,
        fare: Number(row.fare) || 0,
        status: row.status || "scheduled",
        bus_number: row.bus_number,
        operator_name: row.operator_name,
        bus_type: row.bus_type,
        total_seats: totalSeats,
        booked_seats: bookedSeats,
        available_seats: availableSeats,
        facilities: row.facilities,
        origin: row.origin,
        destination: row.destination,
      };
    });

    return res.json(buses);
  } catch (error) {
    console.error("Bus search error:", error);

    return res.status(500).json({
      message: "Failed to fetch buses.",
    });
  }
});

module.exports = router;
