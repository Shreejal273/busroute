const express = require("express");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const userId = req.user.user_id;

    const result = await pool.query(
      `
      SELECT
        notification_id,
        booking_id,
        booking_leg_id,
        schedule_id,
        title,
        message,
        notification_type,
        priority,
        is_read,
        action_url,
        metadata,
        expires_at,
        created_at
      FROM notifications
      WHERE user_id = $1
        AND (
          expires_at IS NULL
          OR expires_at > CURRENT_TIMESTAMP
        )
      ORDER BY created_at DESC
      `,
      [userId],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("Get user notifications error:", error);

    return res.status(500).json({
      message: "Failed to fetch notifications.",
    });
  }
});

router.get("/unread-count", async (req, res) => {
  try {
    const userId = req.user.user_id;

    const result = await pool.query(
      `
      SELECT COUNT(*)::INTEGER AS unread_count
      FROM notifications
      WHERE user_id = $1
        AND is_read = FALSE
        AND (
          expires_at IS NULL
          OR expires_at > CURRENT_TIMESTAMP
        )
      `,
      [userId],
    );

    return res.json({
      unreadCount: result.rows[0].unread_count,
    });
  } catch (error) {
    console.error("Get unread notification count error:", error);

    return res.status(500).json({
      message: "Failed to fetch unread notification count.",
    });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    const userId = req.user.user_id;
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
        AND user_id = $2
      RETURNING *
      `,
      [notificationId, userId],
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
    console.error("Mark user notification read error:", error);

    return res.status(500).json({
      message: "Failed to mark notification as read.",
    });
  }
});

router.patch("/read-all", async (req, res) => {
  try {
    const userId = req.user.user_id;

    const result = await pool.query(
      `
      UPDATE notifications
      SET
        is_read = TRUE,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
        AND is_read = FALSE
      `,
      [userId],
    );

    return res.json({
      message: "All notifications marked as read.",
      updatedCount: result.rowCount,
    });
  } catch (error) {
    console.error("Mark all user notifications read error:", error);

    return res.status(500).json({
      message: "Failed to mark all notifications as read.",
    });
  }
});

module.exports = router;
