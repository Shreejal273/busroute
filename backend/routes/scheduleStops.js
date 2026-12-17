const express = require("express");
const pool = require("../config/database");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

function normalizeStop(point, index) {
  const rawStopId = point?.stop_id;

  const stopId =
    rawStopId !== undefined &&
    rawStopId !== null &&
    String(rawStopId).trim() !== ""
      ? Number(rawStopId)
      : null;

  const rawTime = point?.stop_time ?? point?.time ?? null;

  const normalizedTime =
    rawTime === null || rawTime === undefined || String(rawTime).trim() === ""
      ? null
      : String(rawTime).trim();

  return {
    stop_id: Number.isInteger(stopId) && stopId > 0 ? stopId : null,
    name: String(point?.stop_name ?? point?.name ?? "").trim(),
    address:
      point?.address !== undefined && point?.address !== null
        ? String(point.address).trim()
        : null,
    time: normalizedTime,
    sort_order: index + 1,
  };
}

router.get("/:scheduleId", async (req, res) => {
  try {
    const { scheduleId } = req.params;
    const scheduleIdNumber = Number(scheduleId);

    if (!Number.isInteger(scheduleIdNumber) || scheduleIdNumber <= 0) {
      return res.status(400).json({
        message: "Invalid schedule ID.",
      });
    }

    const scheduleResult = await pool.query(
      `
      SELECT
        s.schedule_id,
        s.departure_time,
        s.arrival_time,
        s.fare,
        r.route_id,
        r.origin,
        r.destination
      FROM schedules s
      JOIN routes r
        ON s.route_id = r.route_id
      WHERE s.schedule_id = $1
      `,
      [scheduleIdNumber],
    );

    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({
        message: "Schedule not found.",
      });
    }

    const result = await pool.query(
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
        CASE
          WHEN stop_type = 'pickup' THEN 1
          WHEN stop_type = 'dropoff' THEN 2
          ELSE 3
        END,
        sort_order ASC
      `,
      [scheduleIdNumber],
    );

    const pickupPoints = result.rows
      .filter((stop) => stop.stop_type === "pickup")
      .map((stop) => ({
        stop_id: Number(stop.stop_id),
        schedule_id: Number(stop.schedule_id),
        stop_type: stop.stop_type,
        stop_name: stop.stop_name,
        address: stop.address || null,
        stop_time: stop.stop_time || null,
        sort_order: Number(stop.sort_order),
      }));

    const dropoffPoints = result.rows
      .filter((stop) => stop.stop_type === "dropoff")
      .map((stop) => ({
        stop_id: Number(stop.stop_id),
        schedule_id: Number(stop.schedule_id),
        stop_type: stop.stop_type,
        stop_name: stop.stop_name,
        address: stop.address || null,
        stop_time: stop.stop_time || null,
        sort_order: Number(stop.sort_order),
      }));

    return res.json({
      schedule: scheduleResult.rows[0],
      pickupPoints,
      dropoffPoints,
    });
  } catch (error) {
    console.error("Get schedule stops error:", error);

    return res.status(500).json({
      message: "Failed to fetch schedule stops.",
    });
  }
});

router.put(
  "/:scheduleId",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    const client = await pool.connect();

    try {
      const { scheduleId } = req.params;
      const scheduleIdNumber = Number(scheduleId);

      const { pickupPoints = [], dropoffPoints = [] } = req.body;

      if (!Number.isInteger(scheduleIdNumber) || scheduleIdNumber <= 0) {
        return res.status(400).json({
          message: "Invalid schedule ID.",
        });
      }

      if (!Array.isArray(pickupPoints) || !Array.isArray(dropoffPoints)) {
        return res.status(400).json({
          message: "Pickup points and drop-off points must be arrays.",
        });
      }

      const normalizedPickupPoints = pickupPoints.map((point, index) =>
        normalizeStop(point, index),
      );

      const normalizedDropoffPoints = dropoffPoints.map((point, index) =>
        normalizeStop(point, index),
      );

      if (normalizedPickupPoints.length === 0) {
        return res.status(400).json({
          message: "At least one pickup point is required.",
        });
      }

      if (normalizedDropoffPoints.length === 0) {
        return res.status(400).json({
          message: "At least one drop-off point is required.",
        });
      }

      for (const point of normalizedPickupPoints) {
        if (!point.name) {
          return res.status(400).json({
            message: "Every pickup point must have a name.",
          });
        }

        if (!point.time) {
          return res.status(400).json({
            message: `Pickup time is required for "${point.name}".`,
          });
        }
      }

      for (const point of normalizedDropoffPoints) {
        if (!point.name) {
          return res.status(400).json({
            message: "Every drop-off point must have a name.",
          });
        }
      }

      const allPoints = [
        ...normalizedPickupPoints.map((point) => ({
          ...point,
          stop_type: "pickup",
        })),
        ...normalizedDropoffPoints.map((point) => ({
          ...point,
          stop_type: "dropoff",
        })),
      ];

      const existingIds = allPoints
        .filter((point) => point.stop_id !== null)
        .map((point) => point.stop_id);

      const uniqueExistingIds = [...new Set(existingIds)];

      if (existingIds.length !== uniqueExistingIds.length) {
        return res.status(400).json({
          message: "A stop cannot be used more than once.",
        });
      }

      await client.query("BEGIN");

      const scheduleResult = await client.query(
        `
        SELECT
          schedule_id,
          departure_time,
          arrival_time
        FROM schedules
        WHERE schedule_id = $1
        FOR UPDATE
        `,
        [scheduleIdNumber],
      );

      if (scheduleResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          message: "Schedule not found.",
        });
      }

      const existingStopsResult = await client.query(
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
          CASE
            WHEN stop_type = 'pickup' THEN 1
            WHEN stop_type = 'dropoff' THEN 2
            ELSE 3
          END,
          sort_order ASC
        FOR UPDATE
        `,
        [scheduleIdNumber],
      );

      const existingStops = existingStopsResult.rows;

      const existingStopMap = new Map(
        existingStops.map((stop) => [Number(stop.stop_id), stop]),
      );

      for (const point of allPoints) {
        if (point.stop_id === null) {
          continue;
        }

        const existingStop = existingStopMap.get(point.stop_id);

        if (!existingStop) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            message: `Stop ${point.stop_id} does not belong to this schedule.`,
          });
        }

        if (existingStop.stop_type !== point.stop_type) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            message: `Stop ${point.stop_id} has an invalid stop type.`,
          });
        }
      }

      const requestedStopIds = new Set(
        allPoints
          .filter((point) => point.stop_id !== null)
          .map((point) => point.stop_id),
      );

      const removedStops = existingStops.filter(
        (stop) => !requestedStopIds.has(Number(stop.stop_id)),
      );

      if (removedStops.length > 0) {
        const removedStopIds = removedStops.map((stop) => Number(stop.stop_id));

        const referencedStopsResult = await client.query(
          `
          SELECT stop_id
          FROM (
            SELECT pickup_stop_id AS stop_id
            FROM booking_legs
            WHERE pickup_stop_id = ANY($1::bigint[])

            UNION

            SELECT dropoff_stop_id AS stop_id
            FROM booking_legs
            WHERE dropoff_stop_id = ANY($1::bigint[])
          ) referenced_stops
          WHERE stop_id IS NOT NULL
          ORDER BY stop_id
          `,
          [removedStopIds],
        );

        if (referencedStopsResult.rows.length > 0) {
          const blockedStopIds = referencedStopsResult.rows.map((row) =>
            Number(row.stop_id),
          );

          const blockedStops = removedStops
            .filter((stop) => blockedStopIds.includes(Number(stop.stop_id)))
            .map((stop) => ({
              stop_id: Number(stop.stop_id),
              stop_name: stop.stop_name,
              stop_type: stop.stop_type,
            }));

          await client.query("ROLLBACK");

          return res.status(409).json({
            message:
              "One or more stops cannot be removed because existing bookings use them. You can edit their details, but you cannot remove them.",
            blockedStops,
          });
        }

        await client.query(
          `
          DELETE FROM schedule_stops
          WHERE schedule_id = $1
            AND stop_id = ANY($2::bigint[])
          `,
          [scheduleIdNumber, removedStopIds],
        );
      }

      const savePoints = [
        ...normalizedPickupPoints.map((point) => ({
          ...point,
          stop_type: "pickup",
        })),
        ...normalizedDropoffPoints.map((point) => ({
          ...point,
          stop_type: "dropoff",
        })),
      ];

      for (const point of savePoints) {
        if (point.stop_id !== null) {
          await client.query(
            `
            UPDATE schedule_stops
            SET
              stop_name = $1,
              address = $2,
              stop_time = $3,
              sort_order = $4
            WHERE stop_id = $5
              AND schedule_id = $6
              AND stop_type = $7
            `,
            [
              point.name,
              point.address,
              point.time,
              point.sort_order,
              point.stop_id,
              scheduleIdNumber,
              point.stop_type,
            ],
          );
        } else {
          await client.query(
            `
            INSERT INTO schedule_stops
            (
              schedule_id,
              stop_type,
              stop_name,
              address,
              stop_time,
              sort_order
            )
            VALUES
            (
              $1,
              $2,
              $3,
              $4,
              $5,
              $6
            )
            `,
            [
              scheduleIdNumber,
              point.stop_type,
              point.name,
              point.address,
              point.time,
              point.sort_order,
            ],
          );
        }
      }

      await client.query("COMMIT");

      const updatedStops = await pool.query(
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
          CASE
            WHEN stop_type = 'pickup' THEN 1
            WHEN stop_type = 'dropoff' THEN 2
            ELSE 3
          END,
          sort_order ASC
        `,
        [scheduleIdNumber],
      );

      const updatedPickupPoints = updatedStops.rows
        .filter((stop) => stop.stop_type === "pickup")
        .map((stop) => ({
          stop_id: Number(stop.stop_id),
          schedule_id: Number(stop.schedule_id),
          stop_type: stop.stop_type,
          stop_name: stop.stop_name,
          address: stop.address || null,
          stop_time: stop.stop_time || null,
          sort_order: Number(stop.sort_order),
        }));

      const updatedDropoffPoints = updatedStops.rows
        .filter((stop) => stop.stop_type === "dropoff")
        .map((stop) => ({
          stop_id: Number(stop.stop_id),
          schedule_id: Number(stop.schedule_id),
          stop_type: stop.stop_type,
          stop_name: stop.stop_name,
          address: stop.address || null,
          stop_time: stop.stop_time || null,
          sort_order: Number(stop.sort_order),
        }));

      return res.json({
        message: "Schedule stops saved successfully.",
        scheduleId: scheduleIdNumber,
        pickupPoints: updatedPickupPoints,
        dropoffPoints: updatedDropoffPoints,
      });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback error:", rollbackError);
      }

      console.error("Save schedule stops error:", error);

      return res.status(500).json({
        message: "Failed to save schedule stops.",
      });
    } finally {
      client.release();
    }
  },
);

module.exports = router;
