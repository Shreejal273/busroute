const express = require("express");
const pool = require("../config/database");

const {
  notifyAllPassengersOfBusDelay,
  notifyScheduleChanged,
  notifyPickupChanged,
  notifyBusCancelled,
} = require("../services/notificationService");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { unread, type } = req.query;

    const conditions = [];
    const values = [];

    if (unread === "true") {
      values.push(false);
      conditions.push(`n.is_read = $${values.length}`);
    }

    if (type) {
      values.push(type);
      conditions.push(`n.notification_type = $${values.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `
      SELECT
        n.notification_id,
        n.user_id,
        n.booking_id,
        n.booking_leg_id,
        n.schedule_id,
        n.title,
        n.message,
        n.notification_type,
        n.priority,
        n.is_read,
        n.action_url,
        n.metadata,
        n.expires_at,
        n.created_at,
        n.updated_at,
        CONCAT(u.first_name, ' ', u.last_name) AS user_name,
        u.username,
        u.mobile
      FROM notifications n
      LEFT JOIN users u
        ON n.user_id = u.user_id
      ${whereClause}
      ORDER BY n.created_at DESC
      `,
      values,
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      message: "Failed to fetch notifications.",
    });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::INTEGER AS total,
        COUNT(*) FILTER (
          WHERE is_read = FALSE
        )::INTEGER AS unread,
        COUNT(*) FILTER (
          WHERE is_read = TRUE
        )::INTEGER AS read,
        COUNT(*) FILTER (
          WHERE notification_type = 'bus_delayed'
        )::INTEGER AS delayed,
        COUNT(*) FILTER (
          WHERE notification_type = 'schedule_changed'
        )::INTEGER AS schedule_changed,
        COUNT(*) FILTER (
          WHERE notification_type = 'pickup_changed'
        )::INTEGER AS pickup_changed,
        COUNT(*) FILTER (
          WHERE notification_type = 'bus_cancelled'
        )::INTEGER AS bus_cancelled
      FROM notifications
    `);

    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Get notification stats error:", error);

    return res.status(500).json({
      message: "Failed to fetch notification statistics.",
    });
  }
});

router.post("/bus-delay", async (req, res) => {
  try {
    const { scheduleId, travelDate, delayMinutes, newDepartureTime, reason } =
      req.body;

    if (!scheduleId) {
      return res.status(400).json({
        message: "Schedule ID is required.",
      });
    }

    if (!travelDate) {
      return res.status(400).json({
        message: "Travel date is required.",
      });
    }

    if (
      delayMinutes === undefined ||
      delayMinutes === null ||
      Number(delayMinutes) <= 0
    ) {
      return res.status(400).json({
        message: "A valid delay in minutes is required.",
      });
    }

    const scheduleResult = await pool.query(
      `
      SELECT
        s.schedule_id,
        s.departure_time,
        s.arrival_time,
        r.origin,
        r.destination,
        b.bus_number
      FROM schedules s
      JOIN routes r
        ON s.route_id = r.route_id
      JOIN buses b
        ON s.bus_id = b.bus_id
      WHERE s.schedule_id = $1
      `,
      [scheduleId],
    );

    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({
        message: "Schedule not found.",
      });
    }

    const notifications = await notifyAllPassengersOfBusDelay({
      scheduleId: Number(scheduleId),
      travelDate,
      delayMinutes: Number(delayMinutes),
      newDepartureTime: newDepartureTime || null,
      reason: reason || null,
    });

    const schedule = scheduleResult.rows[0];

    return res.status(201).json({
      message: "Bus delay notifications sent successfully.",
      notificationCount: notifications.length,
      schedule: {
        scheduleId: schedule.schedule_id,
        busNumber: schedule.bus_number,
        origin: schedule.origin,
        destination: schedule.destination,
        travelDate,
        delayMinutes: Number(delayMinutes),
        newDepartureTime: newDepartureTime || null,
      },
      notifications,
    });
  } catch (error) {
    console.error("Bus delay notification error:", error);

    return res.status(500).json({
      message: "Failed to send bus delay notifications.",
    });
  }
});

router.post("/schedule-change", async (req, res) => {
  try {
    const {
      bookingLegId,
      oldDepartureTime,
      newDepartureTime,
      oldArrivalTime,
      newArrivalTime,
      reason,
    } = req.body;

    if (!bookingLegId) {
      return res.status(400).json({
        message: "Booking leg ID is required.",
      });
    }

    const notification = await notifyScheduleChanged({
      bookingLegId: Number(bookingLegId),
      oldDepartureTime: oldDepartureTime || null,
      newDepartureTime: newDepartureTime || null,
      oldArrivalTime: oldArrivalTime || null,
      newArrivalTime: newArrivalTime || null,
      reason: reason || null,
    });

    return res.status(201).json({
      message: "Schedule change notification sent successfully.",
      notification,
    });
  } catch (error) {
    console.error("Schedule change notification error:", error);

    return res.status(500).json({
      message: "Failed to send schedule change notification.",
    });
  }
});

router.post("/pickup-change", async (req, res) => {
  try {
    const { bookingLegId, oldPickupPoint, newPickupPoint, newPickupTime } =
      req.body;

    if (!bookingLegId) {
      return res.status(400).json({
        message: "Booking leg ID is required.",
      });
    }

    if (!newPickupPoint) {
      return res.status(400).json({
        message: "New pickup point is required.",
      });
    }

    const notification = await notifyPickupChanged({
      bookingLegId: Number(bookingLegId),
      oldPickupPoint: oldPickupPoint || null,
      newPickupPoint,
      newPickupTime: newPickupTime || null,
    });

    return res.status(201).json({
      message: "Pickup change notification sent successfully.",
      notification,
    });
  } catch (error) {
    console.error("Pickup change notification error:", error);

    return res.status(500).json({
      message: "Failed to send pickup change notification.",
    });
  }
});

router.post("/bus-cancelled", async (req, res) => {
  try {
    const { bookingLegId, reason } = req.body;

    if (!bookingLegId) {
      return res.status(400).json({
        message: "Booking leg ID is required.",
      });
    }

    const notification = await notifyBusCancelled({
      bookingLegId: Number(bookingLegId),
      reason: reason || null,
    });

    return res.status(201).json({
      message: "Bus cancellation notification sent successfully.",
      notification,
    });
  } catch (error) {
    console.error("Bus cancellation notification error:", error);

    return res.status(500).json({
      message: "Failed to send bus cancellation notification.",
    });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId)) {
      return res.status(400).json({
        message: "Invalid notification ID.",
      });
    }

    const result = await pool.query(
      `
      UPDATE notifications
      SET
        is_read = TRUE,
        updated_at = CURRENT_TIMESTAMP
      WHERE notification_id = $1
      RETURNING *
      `,
      [notificationId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.json({
      message: "Notification marked as read.",
      notification: result.rows[0],
    });
  } catch (error) {
    console.error("Mark notification read error:", error);

    return res.status(500).json({
      message: "Failed to mark notification as read.",
    });
  }
});

router.patch("/read-all", async (req, res) => {
  try {
    const result = await pool.query(
      `
      UPDATE notifications
      SET
        is_read = TRUE,
        updated_at = CURRENT_TIMESTAMP
      WHERE is_read = FALSE
      `,
    );

    return res.json({
      message: "All notifications marked as read.",
      updatedCount: result.rowCount,
    });
  } catch (error) {
    console.error("Mark all notifications read error:", error);

    return res.status(500).json({
      message: "Failed to mark all notifications as read.",
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId)) {
      return res.status(400).json({
        message: "Invalid notification ID.",
      });
    }

    const result = await pool.query(
      `
      DELETE FROM notifications
      WHERE notification_id = $1
      RETURNING notification_id
      `,
      [notificationId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.json({
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      message: "Failed to delete notification.",
    });
  }
});

module.exports = router;
