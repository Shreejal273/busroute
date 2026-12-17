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
        da.assignment_id,
        da.schedule_id,
        da.driver_id,
        da.assigned_by,
        da.assigned_at,
        da.unassigned_at,
        da.status,

        u.first_name,
        u.last_name,
        u.username,
        u.mobile,

        dp.driver_profile_id,
        dp.license_number,
        dp.license_expiry,
        dp.employment_status,

        s.travel_date,
        s.departure_time,
        s.arrival_time,
        s.status AS schedule_status,

        b.bus_id,
        b.bus_number,
        b.bus_type,

        r.route_id,
        r.origin,
        r.destination

      FROM driver_assignments da

      INNER JOIN users u
        ON da.driver_id = u.user_id

      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id

      INNER JOIN schedules s
        ON da.schedule_id = s.schedule_id

      INNER JOIN buses b
        ON s.bus_id = b.bus_id

      INNER JOIN routes r
        ON s.route_id = r.route_id

      WHERE da.status = 'active'

      ORDER BY
        s.travel_date ASC,
        s.departure_time ASC,
        da.assignment_id ASC
    `);

    return res.json(result.rows);
  } catch (error) {
    console.error("Get driver assignments error:", error);

    return res.status(500).json({
      message: "Failed to fetch driver assignments.",
    });
  }
});

router.get("/drivers", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.username,
        u.mobile,

        dp.driver_profile_id,
        dp.license_number,
        dp.license_expiry,
        dp.employment_status

      FROM users u

      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id

      WHERE u.role = 'driver'
        AND dp.employment_status = 'active'

      ORDER BY
        u.first_name ASC,
        u.last_name ASC,
        u.user_id ASC
    `);

    return res.json(result.rows);
  } catch (error) {
    console.error("Get assignable drivers error:", error);

    return res.status(500).json({
      message: "Failed to fetch assignable drivers.",
    });
  }
});

router.get("/:scheduleId", async (req, res) => {
  try {
    const { scheduleId } = req.params;

    if (!Number.isInteger(Number(scheduleId)) || Number(scheduleId) <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        da.assignment_id,
        da.schedule_id,
        da.driver_id,
        da.assigned_by,
        da.assigned_at,
        da.unassigned_at,
        da.status,

        u.first_name,
        u.last_name,
        u.username,
        u.mobile,

        dp.driver_profile_id,
        dp.license_number,
        dp.license_expiry,
        dp.employment_status

      FROM driver_assignments da

      INNER JOIN users u
        ON da.driver_id = u.user_id

      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id

      WHERE da.schedule_id = $1
        AND da.status = 'active'

      LIMIT 1
      `,
      [Number(scheduleId)],
    );

    if (result.rows.length === 0) {
      return res.json(null);
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Get schedule driver assignment error:", error);

    return res.status(500).json({
      message: "Failed to fetch schedule driver assignment.",
    });
  }
});

router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    const { schedule_id, driver_id } = req.body;

    if (!Number.isInteger(Number(schedule_id)) || Number(schedule_id) <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    if (!Number.isInteger(Number(driver_id)) || Number(driver_id) <= 0) {
      return res.status(400).json({
        message: "Invalid driver ID.",
      });
    }

    const scheduleId = Number(schedule_id);
    const driverId = Number(driver_id);

    const scheduleResult = await client.query(
      `
      SELECT
        schedule_id,
        travel_date,
        departure_time,
        arrival_time,
        status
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

    const schedule = scheduleResult.rows[0];

    const driverResult = await client.query(
      `
      SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.username,
        u.role,

        dp.driver_profile_id,
        dp.license_number,
        dp.license_expiry,
        dp.employment_status

      FROM users u

      INNER JOIN driver_profiles dp
        ON dp.user_id = u.user_id

      WHERE u.user_id = $1
        AND u.role = 'driver'
      `,
      [driverId],
    );

    if (driverResult.rows.length === 0) {
      return res.status(404).json({
        message: "Driver not found.",
      });
    }

    const driver = driverResult.rows[0];

    if (driver.employment_status !== "active") {
      return res.status(409).json({
        message: "This driver is not active and cannot be assigned.",
      });
    }

    const existingScheduleAssignment = await client.query(
      `
      SELECT
        da.assignment_id,
        da.driver_id,
        u.first_name,
        u.last_name,
        u.username

      FROM driver_assignments da

      INNER JOIN users u
        ON da.driver_id = u.user_id

      WHERE da.schedule_id = $1
        AND da.status = 'active'

      LIMIT 1
      `,
      [scheduleId],
    );

    if (existingScheduleAssignment.rows.length > 0) {
      const existing = existingScheduleAssignment.rows[0];

      if (Number(existing.driver_id) === driverId) {
        return res.status(409).json({
          message: "This driver is already assigned to this schedule.",
        });
      }

      return res.status(409).json({
        message: `This schedule is already assigned to ${existing.first_name} ${existing.last_name}.`,
      });
    }

    const overlappingAssignment = await client.query(
      `
      SELECT
        da.assignment_id,
        da.schedule_id,
        s.travel_date,
        s.departure_time,
        s.arrival_time,
        r.origin,
        r.destination,
        b.bus_number

      FROM driver_assignments da

      INNER JOIN schedules s
        ON da.schedule_id = s.schedule_id

      INNER JOIN routes r
        ON s.route_id = r.route_id

      INNER JOIN buses b
        ON s.bus_id = b.bus_id

      WHERE da.driver_id = $1
        AND da.status = 'active'
        AND (
          (s.travel_date::timestamp + s.departure_time)
          <
          (
            $2::date::timestamp
            + $4::time
            + CASE
                WHEN $4::time < $3::time
                THEN INTERVAL '1 day'
                ELSE INTERVAL '0 day'
              END
          )
        )
        AND
        (
          s.travel_date::timestamp
          + s.arrival_time
          + CASE
              WHEN s.arrival_time < s.departure_time
              THEN INTERVAL '1 day'
              ELSE INTERVAL '0 day'
            END
        )
        >
        ($2::date::timestamp + $3::time)
      LIMIT 1
      `,
      [
        driverId,
        schedule.travel_date,
        schedule.departure_time,
        schedule.arrival_time,
      ],
    );

    if (overlappingAssignment.rows.length > 0) {
      const overlapping = overlappingAssignment.rows[0];

      return res.status(409).json({
        message:
          `Driver is already assigned to an overlapping schedule: ` +
          `${overlapping.origin} → ${overlapping.destination} ` +
          `on ${overlapping.travel_date} ` +
          `at ${overlapping.departure_time}.`,
      });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `
      INSERT INTO driver_assignments (
        schedule_id,
        driver_id,
        assigned_by,
        status
      )
      VALUES ($1, $2, $3, 'active')
      RETURNING
        assignment_id,
        schedule_id,
        driver_id,
        assigned_by,
        assigned_at,
        unassigned_at,
        status
      `,
      [scheduleId, driverId, req.user.user_id],
    );

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Driver assigned successfully.",
      assignment: {
        ...result.rows[0],
        driver: {
          user_id: driver.user_id,
          first_name: driver.first_name,
          last_name: driver.last_name,
          username: driver.username,
          license_number: driver.license_number,
          license_expiry: driver.license_expiry,
        },
      },
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Driver assignment rollback error:", rollbackError);
    }

    console.error("Create driver assignment error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "This schedule already has an active driver assignment.",
      });
    }

    return res.status(500).json({
      message: "Failed to assign driver.",
    });
  } finally {
    client.release();
  }
});

router.delete("/:scheduleId", async (req, res) => {
  const client = await pool.connect();

  try {
    const { scheduleId } = req.params;

    if (!Number.isInteger(Number(scheduleId)) || Number(scheduleId) <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const result = await client.query(
      `
      UPDATE driver_assignments
      SET
        status = 'inactive',
        unassigned_at = CURRENT_TIMESTAMP
      WHERE schedule_id = $1
        AND status = 'active'
      RETURNING
        assignment_id,
        schedule_id,
        driver_id,
        assigned_by,
        assigned_at,
        unassigned_at,
        status
      `,
      [Number(scheduleId)],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "No active driver assignment found for this schedule.",
      });
    }

    return res.json({
      message: "Driver unassigned successfully.",
      assignment: result.rows[0],
    });
  } catch (error) {
    console.error("Unassign driver error:", error);

    return res.status(500).json({
      message: "Failed to unassign driver.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
