const express = require("express");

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
        s.schedule_id,
        s.bus_id,
        s.route_id,
        s.departure_time,
        s.arrival_time,
        s.fare,
        s.travel_date,
        s.status,

        b.bus_number,
        b.operator_name,
        b.bus_type,
        b.total_seats,
        b.facilities,

        r.origin,
        r.destination

      FROM schedules s

      INNER JOIN buses b
        ON s.bus_id = b.bus_id

      INNER JOIN routes r
        ON s.route_id = r.route_id

      ORDER BY
        CASE
          WHEN s.travel_date IS NULL THEN 1
          ELSE 0
        END,
        s.travel_date ASC,
        s.departure_time ASC,
        s.schedule_id DESC
    `);

    const schedules = result.rows.map((schedule) => ({
      schedule_id: Number(schedule.schedule_id),

      bus_id: Number(schedule.bus_id),

      route_id: Number(schedule.route_id),

      departure_time: schedule.departure_time,

      arrival_time: schedule.arrival_time,

      fare: Number(schedule.fare) || 0,

      travel_date: schedule.travel_date,

      status: schedule.status || "scheduled",

      bus_number: schedule.bus_number,

      operator_name: schedule.operator_name,

      bus_type: schedule.bus_type,

      total_seats: Number(schedule.total_seats) || 0,

      facilities: schedule.facilities,

      origin: schedule.origin,

      destination: schedule.destination,
    }));

    res.json(schedules);
  } catch (error) {
    console.error("Admin schedules error:", error);

    res.status(500).json({
      message: "Failed to fetch schedules.",
    });
  }
});

router.get("/:scheduleId", async (req, res) => {
  try {
    const { scheduleId } = req.params;

    const result = await pool.query(
      `
          SELECT
            s.schedule_id,
            s.bus_id,
            s.route_id,
            s.departure_time,
            s.arrival_time,
            s.fare,
            s.travel_date,
            s.status,

            b.bus_number,
            b.operator_name,
            b.bus_type,
            b.total_seats,
            b.facilities,

            r.origin,
            r.destination

          FROM schedules s

          INNER JOIN buses b
            ON s.bus_id = b.bus_id

          INNER JOIN routes r
            ON s.route_id = r.route_id

          WHERE s.schedule_id = $1
          `,
      [scheduleId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Schedule not found.",
      });
    }

    const schedule = result.rows[0];

    res.json({
      schedule_id: Number(schedule.schedule_id),

      bus_id: Number(schedule.bus_id),

      route_id: Number(schedule.route_id),

      departure_time: schedule.departure_time,

      arrival_time: schedule.arrival_time,

      fare: Number(schedule.fare) || 0,

      travel_date: schedule.travel_date,

      status: schedule.status || "scheduled",

      bus_number: schedule.bus_number,

      operator_name: schedule.operator_name,

      bus_type: schedule.bus_type,

      total_seats: Number(schedule.total_seats) || 0,

      facilities: schedule.facilities,

      origin: schedule.origin,

      destination: schedule.destination,
    });
  } catch (error) {
    console.error("Get schedule error:", error);

    res.status(500).json({
      message: "Failed to fetch schedule.",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      bus_id,
      route_id,
      departure_time,
      arrival_time,
      fare,
      travel_date,
      status,
    } = req.body;

    if (!bus_id) {
      return res.status(400).json({
        message: "Bus is required.",
      });
    }

    if (!route_id) {
      return res.status(400).json({
        message: "Route is required.",
      });
    }

    if (!departure_time) {
      return res.status(400).json({
        message: "Departure time is required.",
      });
    }

    if (!arrival_time) {
      return res.status(400).json({
        message: "Arrival time is required.",
      });
    }

    if (fare === undefined || fare === null || Number(fare) < 0) {
      return res.status(400).json({
        message: "A valid fare is required.",
      });
    }

    if (!travel_date) {
      return res.status(400).json({
        message: "Travel date is required.",
      });
    }

    const busResult = await pool.query(
      `
        SELECT bus_id
        FROM buses
        WHERE bus_id = $1
        `,
      [bus_id],
    );

    if (busResult.rows.length === 0) {
      return res.status(404).json({
        message: "Selected bus not found.",
      });
    }

    const routeResult = await pool.query(
      `
        SELECT route_id
        FROM routes
        WHERE route_id = $1
        `,
      [route_id],
    );

    if (routeResult.rows.length === 0) {
      return res.status(404).json({
        message: "Selected route not found.",
      });
    }

    const duplicateResult = await pool.query(
      `
        SELECT schedule_id
        FROM schedules

        WHERE bus_id = $1
          AND route_id = $2
          AND departure_time = $3
          AND travel_date = $4

        LIMIT 1
        `,
      [bus_id, route_id, departure_time, travel_date],
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        message:
          "A trip for this bus, route, departure time and travel date already exists.",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO schedules
        (
          bus_id,
          route_id,
          departure_time,
          arrival_time,
          fare,
          travel_date,
          status
        )

        VALUES
        (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7
        )

        RETURNING
          schedule_id,
          bus_id,
          route_id,
          departure_time,
          arrival_time,
          fare,
          travel_date,
          status
        `,
      [
        bus_id,
        route_id,
        departure_time,
        arrival_time,
        Number(fare),
        travel_date,
        status || "scheduled",
      ],
    );

    res.status(201).json({
      message: "Trip created successfully.",

      schedule: result.rows[0],
    });
  } catch (error) {
    console.error("Create schedule error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A duplicate trip already exists.",
      });
    }

    res.status(500).json({
      message: "Failed to create trip.",
    });
  }
});

router.put("/:scheduleId", async (req, res) => {
  try {
    const { scheduleId } = req.params;

    const {
      bus_id,
      route_id,
      departure_time,
      arrival_time,
      fare,
      travel_date,
      status,
    } = req.body;

    if (!bus_id) {
      return res.status(400).json({
        message: "Bus is required.",
      });
    }

    if (!route_id) {
      return res.status(400).json({
        message: "Route is required.",
      });
    }

    if (!departure_time) {
      return res.status(400).json({
        message: "Departure time is required.",
      });
    }

    if (!arrival_time) {
      return res.status(400).json({
        message: "Arrival time is required.",
      });
    }

    if (fare === undefined || fare === null || Number(fare) < 0) {
      return res.status(400).json({
        message: "A valid fare is required.",
      });
    }

    if (!travel_date) {
      return res.status(400).json({
        message: "Travel date is required.",
      });
    }

    const scheduleResult = await pool.query(
      `
          SELECT schedule_id
          FROM schedules
          WHERE schedule_id = $1
          `,
      [scheduleId],
    );

    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({
        message: "Schedule not found.",
      });
    }

    const busResult = await pool.query(
      `
          SELECT bus_id
          FROM buses
          WHERE bus_id = $1
          `,
      [bus_id],
    );

    if (busResult.rows.length === 0) {
      return res.status(404).json({
        message: "Selected bus not found.",
      });
    }

    const routeResult = await pool.query(
      `
          SELECT route_id
          FROM routes
          WHERE route_id = $1
          `,
      [route_id],
    );

    if (routeResult.rows.length === 0) {
      return res.status(404).json({
        message: "Selected route not found.",
      });
    }

    const duplicateResult = await pool.query(
      `
          SELECT schedule_id
          FROM schedules

          WHERE bus_id = $1
            AND route_id = $2
            AND departure_time = $3
            AND travel_date = $4
            AND schedule_id <> $5

          LIMIT 1
          `,
      [bus_id, route_id, departure_time, travel_date, scheduleId],
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        message:
          "Another trip with the same bus, route, departure time and travel date already exists.",
      });
    }

    const result = await pool.query(
      `
          UPDATE schedules

          SET
            bus_id = $1,
            route_id = $2,
            departure_time = $3,
            arrival_time = $4,
            fare = $5,
            travel_date = $6,
            status = $7

          WHERE schedule_id = $8

          RETURNING
            schedule_id,
            bus_id,
            route_id,
            departure_time,
            arrival_time,
            fare,
            travel_date,
            status
          `,
      [
        bus_id,
        route_id,
        departure_time,
        arrival_time,
        Number(fare),
        travel_date,
        status || "scheduled",
        scheduleId,
      ],
    );

    res.json({
      message: "Trip updated successfully.",

      schedule: result.rows[0],
    });
  } catch (error) {
    console.error("Update schedule error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A duplicate trip already exists.",
      });
    }

    res.status(500).json({
      message: "Failed to update trip.",
    });
  }
});

router.delete("/:scheduleId", async (req, res) => {
  const client = await pool.connect();

  try {
    const { scheduleId } = req.params;

    await client.query("BEGIN");

    const scheduleResult = await client.query(
      `
          SELECT
            schedule_id
          FROM schedules
          WHERE schedule_id = $1
          FOR UPDATE
          `,
      [scheduleId],
    );

    if (scheduleResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Schedule not found.",
      });
    }

    const bookingResult = await client.query(
      `
          SELECT
            booking_leg_id
          FROM booking_legs
          WHERE schedule_id = $1
          LIMIT 1
          `,
      [scheduleId],
    );

    if (bookingResult.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        message: "This trip cannot be deleted because it has booking history.",
      });
    }

    await client.query(
      `
        DELETE FROM schedule_stops
        WHERE schedule_id = $1
        `,
      [scheduleId],
    );

    await client.query(
      `
        DELETE FROM schedules
        WHERE schedule_id = $1
        `,
      [scheduleId],
    );

    await client.query("COMMIT");

    res.json({
      message: "Trip deleted successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Delete schedule error:", error);

    res.status(500).json({
      message: "Unable to delete this trip.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
