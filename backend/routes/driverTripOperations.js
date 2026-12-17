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

// Get trip operation details
router.get("/trips/:scheduleId", async (req, res) => {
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
        dto.operation_id,
        dto.assignment_id,
        dto.status,
        dto.started_at,
        dto.completed_at
      FROM driver_assignments da
      INNER JOIN driver_trip_operations dto
        ON dto.assignment_id = da.assignment_id
      WHERE da.schedule_id = $1
        AND da.driver_id = $2
      ORDER BY
        CASE WHEN da.status = 'active' THEN 0 ELSE 1 END,
        da.assignment_id DESC
      LIMIT 1
      `,
      [scheduleId, req.user.user_id],
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        operation: null,
      });
    }

    return res.status(200).json({
      operation: result.rows[0],
    });
  } catch (error) {
    console.error("Get driver trip operation error:", error);

    return res.status(500).json({
      message: "Failed to load trip operation.",
    });
  }
});

// Start trip
router.post("/trips/:scheduleId/start", async (req, res) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    const scheduleId = Number(req.params.scheduleId);

    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const assignmentResult = await client.query(
      `
      SELECT
        da.assignment_id,
        da.schedule_id,
        da.driver_id,
        da.status AS assignment_status,
        s.travel_date,
        s.departure_time,
        s.arrival_time,
        s.status AS schedule_status,
        (
          s.travel_date =
          (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu')::date
        ) AS is_travel_date_today
      FROM driver_assignments da
      INNER JOIN schedules s
        ON da.schedule_id = s.schedule_id
      WHERE da.schedule_id = $1
        AND da.driver_id = $2
      ORDER BY
        CASE WHEN da.status = 'active' THEN 0 ELSE 1 END,
        da.assignment_id DESC
      LIMIT 1
      `,
      [scheduleId, req.user.user_id],
    );

    if (assignmentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        message: "This trip is not assigned to you.",
      });
    }

    const assignment = assignmentResult.rows[0];

    if (assignment.assignment_status !== "active") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        message: "This driver assignment is no longer active.",
      });
    }

    // Start Trip is restricted to its scheduled travel date.
    if (!assignment.is_travel_date_today) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        message: "You can only start a trip on its scheduled travel date.",
      });
    }

    const operationResult = await client.query(
      `
      SELECT
        operation_id,
        assignment_id,
        status,
        started_at,
        completed_at
      FROM driver_trip_operations
      WHERE assignment_id = $1
      FOR UPDATE
      `,
      [assignment.assignment_id],
    );

    let operation = operationResult.rows[0];

    if (operation && operation.status === "in_progress") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        message: "This trip has already been started.",
        operation,
      });
    }

    if (operation && operation.status === "completed") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        message: "This trip has already been completed.",
        operation,
      });
    }

    if (!operation) {
      const insertResult = await client.query(
        `
        INSERT INTO driver_trip_operations (
          assignment_id,
          status,
          started_at,
          updated_at
        )
        VALUES (
          $1,
          'in_progress',
          CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu',
          CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu'
        )
        RETURNING
          operation_id,
          assignment_id,
          status,
          started_at,
          completed_at
        `,
        [assignment.assignment_id],
      );

      operation = insertResult.rows[0];
    } else {
      const updateResult = await client.query(
        `
        UPDATE driver_trip_operations
        SET
          status = 'in_progress',
          started_at = CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu',
          completed_at = NULL,
          updated_at = CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu'
        WHERE operation_id = $1
        RETURNING
          operation_id,
          assignment_id,
          status,
          started_at,
          completed_at
        `,
        [operation.operation_id],
      );

      operation = updateResult.rows[0];
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      message: "Trip started successfully.",
      scheduleId,
      operation,
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Start driver trip error:", error);

    return res.status(500).json({
      message: "Failed to start trip.",
    });
  } finally {
    client.release();
  }
});

// Complete trip
router.post("/trips/:scheduleId/complete", async (req, res) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    const scheduleId = Number(req.params.scheduleId);

    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const assignmentResult = await client.query(
      `
      SELECT
        da.assignment_id,
        da.schedule_id,
        da.driver_id,
        da.status AS assignment_status,
        s.travel_date
      FROM driver_assignments da
      INNER JOIN schedules s
        ON da.schedule_id = s.schedule_id
      WHERE da.schedule_id = $1
        AND da.driver_id = $2
      ORDER BY
        CASE WHEN da.status = 'active' THEN 0 ELSE 1 END,
        da.assignment_id DESC
      LIMIT 1
      `,
      [scheduleId, req.user.user_id],
    );

    if (assignmentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        message: "This trip is not assigned to you.",
      });
    }

    const assignment = assignmentResult.rows[0];

    if (assignment.assignment_status !== "active") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        message: "This driver assignment is no longer active.",
      });
    }

    // No travel-date restriction when completing a trip.

    const operationResult = await client.query(
      `
      SELECT
        operation_id,
        assignment_id,
        status,
        started_at,
        completed_at
      FROM driver_trip_operations
      WHERE assignment_id = $1
      FOR UPDATE
      `,
      [assignment.assignment_id],
    );

    const operation = operationResult.rows[0];

    if (!operation) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        message: "This trip has not been started.",
      });
    }

    if (operation.status === "completed") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        message: "This trip has already been completed.",
        operation,
      });
    }

    if (operation.status !== "in_progress") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        message: "Only an in-progress trip can be completed.",
      });
    }

    const updateResult = await client.query(
      `
      UPDATE driver_trip_operations
      SET
        status = 'completed',
        completed_at = CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu',
        updated_at = CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kathmandu'
      WHERE operation_id = $1
      RETURNING
        operation_id,
        assignment_id,
        status,
        started_at,
        completed_at
      `,
      [operation.operation_id],
    );

    const completedOperation = updateResult.rows[0];

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      message: "Trip completed successfully.",
      scheduleId,
      operation: completedOperation,
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Complete driver trip error:", error);

    return res.status(500).json({
      message: "Failed to complete trip.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
