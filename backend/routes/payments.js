const express = require("express");
const { randomUUID } = require("node:crypto");

const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const {
  notifyBookingConfirmed,
  notifyPaymentConfirmed,
} = require("../services/notificationService");

const router = express.Router();

const validUuid = (value) => {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
};

const toPaisa = (value) => {
  const input = String(value).trim();

  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(input)) {
    return null;
  }

  const normalized = input.replace(/,/g, "");
  const [whole, fraction = ""] = normalized.split(".");

  if (/[^0]/.test(fraction.slice(2))) {
    return null;
  }

  const result = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));

  return Number.isSafeInteger(result) ? result : null;
};

const sameAmount = (first, second) => {
  const firstAmount = toPaisa(first);
  const secondAmount = toPaisa(second);

  return (
    firstAmount !== null &&
    secondAmount !== null &&
    firstAmount > 0 &&
    firstAmount === secondAmount
  );
};

const getPayment = async (transactionUuid, userId = null) => {
  const result = await pool.query(
    `
    SELECT
      p.*,
      b.user_id,
      b.total_fare,
      b.booking_status,
      b.payment_status AS booking_payment_status,
      p.expires_at > clock_timestamp() AS is_active
    FROM payments p
    JOIN bookings b
      ON p.booking_id = b.booking_id
    WHERE p.transaction_uuid = $1
      AND ($2::integer IS NULL OR b.user_id = $2)
    `,
    [transactionUuid, userId],
  );

  return result.rows[0] || null;
};

const paymentResult = (payment) => ({
  paymentId: Number(payment.payment_id),
  bookingId: Number(payment.booking_id),
  transactionUuid: payment.transaction_uuid,
  paymentMethod: payment.payment_method || "esewa",
  amount: Number(payment.amount),
  paymentStatus: payment.payment_status,
  bookingStatus: payment.booking_status,
  expiresAt: payment.expires_at,
  ticketAvailable:
    payment.payment_status === "completed" &&
    payment.booking_status === "confirmed",
});

const getScheduleKeys = async (client, bookingId) => {
  const result = await client.query(
    `
    SELECT DISTINCT
      schedule_id,
      TO_CHAR(travel_date, 'YYYY-MM-DD') AS travel_date
    FROM booking_legs
    WHERE booking_id = $1
    `,
    [bookingId],
  );

  const keys = result.rows.map(
    (leg) => `${leg.schedule_id}:${leg.travel_date}`,
  );

  return [...new Set(keys)].sort();
};

const lockSchedules = async (client, keys) => {
  for (const key of keys) {
    await client.query(
      `
      SELECT pg_advisory_xact_lock(hashtext($1))
      `,
      [key],
    );
  }
};

const checkBookingAvailability = async (client, bookingId) => {
  const legsResult = await client.query(
    `
    SELECT
      booking_leg_id,
      leg_type,
      schedule_id,
      TO_CHAR(travel_date, 'YYYY-MM-DD') AS travel_date
    FROM booking_legs
    WHERE booking_id = $1
    ORDER BY schedule_id, travel_date
    `,
    [bookingId],
  );

  const legs = legsResult.rows;

  if (
    legs.length < 1 ||
    legs.length > 2 ||
    !legs.some((leg) => leg.leg_type === "departure") ||
    (legs.length === 2 && !legs.some((leg) => leg.leg_type === "return"))
  ) {
    return {
      available: false,
      reason: "Invalid booking journeys.",
    };
  }

  const uniqueKeys = new Set(
    legs.map((leg) => `${leg.schedule_id}:${leg.travel_date}`),
  );

  if (uniqueKeys.size !== legs.length) {
    return {
      available: false,
      reason: "Duplicate booking schedules.",
    };
  }

  for (const leg of legs) {
    const scheduleResult = await client.query(
      `
      SELECT
        s.schedule_id,
        s.status,
        b.total_seats,
        (
          (
            s.travel_date + s.departure_time
          ) AT TIME ZONE 'Asia/Kathmandu'
        ) > clock_timestamp() AS departure_valid
      FROM schedules s
      JOIN buses b
        ON s.bus_id = b.bus_id
      WHERE s.schedule_id = $1
        AND s.travel_date = $2::date
      FOR UPDATE OF s
      `,
      [leg.schedule_id, leg.travel_date],
    );

    if (scheduleResult.rows.length === 0) {
      return {
        available: false,
        reason: "Schedule no longer exists.",
      };
    }

    const schedule = scheduleResult.rows[0];

    if (
      schedule.status &&
      String(schedule.status).toLowerCase() !== "scheduled"
    ) {
      return {
        available: false,
        reason: "Schedule is unavailable.",
      };
    }

    if (!schedule.departure_valid) {
      return {
        available: false,
        reason: "Departure time has passed.",
      };
    }

    const tripResult = await client.query(
      `
      SELECT 1
      FROM driver_assignments da
      JOIN driver_trip_operations dto
        ON dto.assignment_id = da.assignment_id
      WHERE da.schedule_id = $1
        AND LOWER(TRIM(COALESCE(dto.status, '')))
          IN ('in_progress', 'completed')
      LIMIT 1
      `,
      [leg.schedule_id],
    );

    if (tripResult.rows.length > 0) {
      return {
        available: false,
        reason: "The trip has already started.",
      };
    }

    const seatResult = await client.query(
      `
      SELECT seat_number
      FROM booking_seats
      WHERE booking_leg_id = $1
        AND booking_id = $2
      `,
      [leg.booking_leg_id, bookingId],
    );

    const seats = seatResult.rows.map((row) => Number(row.seat_number));
    const capacity = Number(schedule.total_seats);

    if (
      seats.length === 0 ||
      !Number.isSafeInteger(capacity) ||
      capacity <= 0 ||
      new Set(seats).size !== seats.length ||
      seats.some(
        (seat) => !Number.isSafeInteger(seat) || seat <= 0 || seat > capacity,
      )
    ) {
      return {
        available: false,
        reason: "Invalid or missing seats.",
      };
    }

    const conflictResult = await client.query(
      `
      SELECT DISTINCT bs.seat_number
      FROM booking_seats bs
      JOIN booking_legs bl
        ON bs.booking_leg_id = bl.booking_leg_id
      JOIN bookings b
        ON bl.booking_id = b.booking_id
      WHERE bl.schedule_id = $1
        AND bl.travel_date = $2::date
        AND b.booking_id <> $3
        AND bs.seat_number::integer = ANY($4::integer[])
        AND (
          b.booking_status = 'confirmed'
          OR (
            b.booking_status = 'pending'
            AND EXISTS (
              SELECT 1
              FROM payments p
              WHERE p.booking_id = b.booking_id
                AND p.payment_status = 'pending'
                AND p.expires_at > clock_timestamp()
            )
          )
        )
      `,
      [leg.schedule_id, leg.travel_date, bookingId, seats],
    );

    if (conflictResult.rows.length > 0) {
      return {
        available: false,
        reason: "Some selected seats are no longer available.",
        scheduleId: Number(leg.schedule_id),
        conflictingSeats: conflictResult.rows.map((row) =>
          Number(row.seat_number),
        ),
      };
    }
  }

  return {
    available: true,
  };
};

router.post("/mock/process", authMiddleware, async (req, res) => {
  let client;
  let transactionStarted = false;
  let confirmedNow = false;
  let result;
  let responseStatus = 200;

  try {
    const { transactionUuid, outcome } = req.body || {};

    if (!validUuid(transactionUuid)) {
      return res.status(400).json({
        message: "A valid transaction UUID is required.",
      });
    }

    if (!["success", "failed", "cancelled"].includes(outcome)) {
      return res.status(400).json({
        message: "Invalid eSewa demo payment outcome.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const initialResult = await client.query(
      `
      SELECT booking_id
      FROM payments
      WHERE transaction_uuid = $1
      `,
      [transactionUuid],
    );

    if (initialResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        message: "Payment not found.",
      });
    }

    const bookingId = initialResult.rows[0].booking_id;

    const scheduleKeys = await getScheduleKeys(client, bookingId);

    await lockSchedules(client, scheduleKeys);

    const lockedResult = await client.query(
      `
      SELECT
        p.*,
        b.user_id,
        b.total_fare,
        b.booking_status,
        b.payment_status AS booking_payment_status,
        p.expires_at > clock_timestamp() AS is_active
      FROM payments p
      JOIN bookings b
        ON p.booking_id = b.booking_id
      WHERE p.transaction_uuid = $1
        AND b.user_id = $2
      FOR UPDATE OF b, p
      `,
      [transactionUuid, req.user.user_id],
    );

    if (lockedResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        message: "Payment not found.",
      });
    }

    const payment = lockedResult.rows[0];

    if (
      payment.payment_status === "completed" ||
      payment.payment_status === "review_required"
    ) {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.json(paymentResult(payment));
    }

    if (payment.payment_status !== "pending") {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(409).json({
        ...paymentResult(payment),
        message: "This payment is no longer available.",
      });
    }

    if (payment.booking_status !== "pending") {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(409).json({
        ...paymentResult(payment),
        message: "This booking is no longer awaiting payment.",
      });
    }

    if (!payment.is_active) {
      await client.query(
        `
        UPDATE payments
        SET
          payment_status = 'expired',
          payment_method = 'esewa',
          payment_response = $1::jsonb,
          updated_at = CURRENT_TIMESTAMP
        WHERE payment_id = $2
        `,
        [
          JSON.stringify({
            outcome: "expired",
            source: "esewa_demo",
            processedAt: new Date().toISOString(),
          }),
          payment.payment_id,
        ],
      );

      await client.query(
        `
        UPDATE bookings
        SET payment_status = 'expired'
        WHERE booking_id = $1
          AND booking_status = 'pending'
        `,
        [payment.booking_id],
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(409).json({
        ...paymentResult({
          ...payment,
          payment_status: "expired",
          payment_method: "esewa",
          booking_payment_status: "expired",
        }),
        message: "The payment reservation has expired.",
      });
    }

    if (!sameAmount(payment.amount, payment.total_fare)) {
      throw new Error("Payment amount does not match the booking fare.");
    }

    if (outcome === "success") {
      const availability = await checkBookingAvailability(
        client,
        payment.booking_id,
      );

      if (!availability.available) {
        const reviewResponse = {
          outcome: "success",
          source: "esewa_demo",
          reviewReason: availability.reason,
          processedAt: new Date().toISOString(),
        };

        await client.query(
          `
          UPDATE payments
          SET
            payment_status = 'review_required',
            payment_method = 'esewa',
            payment_response = $1::jsonb,
            updated_at = CURRENT_TIMESTAMP
          WHERE payment_id = $2
          `,
          [JSON.stringify(reviewResponse), payment.payment_id],
        );

        await client.query(
          `
          UPDATE bookings
          SET payment_status = 'review_required'
          WHERE booking_id = $1
          `,
          [payment.booking_id],
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(409).json({
          ...paymentResult({
            ...payment,
            payment_status: "review_required",
            payment_method: "esewa",
            booking_payment_status: "review_required",
          }),
          message: availability.reason,
        });
      }

      const transactionCode = `ESEWA-DEMO-${randomUUID()}`;

      await client.query(
        `
        UPDATE payments
        SET
          payment_method = 'esewa',
          payment_status = 'completed',
          transaction_code = $1,
          payment_response = $2::jsonb,
          updated_at = CURRENT_TIMESTAMP
        WHERE payment_id = $3
        `,
        [
          transactionCode,
          JSON.stringify({
            outcome: "success",
            source: "esewa_demo",
            transactionCode,
            processedAt: new Date().toISOString(),
          }),
          payment.payment_id,
        ],
      );

      await client.query(
        `
        UPDATE bookings
        SET
          booking_status = 'confirmed',
          payment_status = 'paid',
          payment_method = 'esewa'
        WHERE booking_id = $1
        `,
        [payment.booking_id],
      );

      confirmedNow = true;

      result = paymentResult({
        ...payment,
        payment_status: "completed",
        booking_status: "confirmed",
        payment_method: "esewa",
        transaction_code: transactionCode,
      });
    } else {
      const transactionStatus = "failed";

      await client.query(
        `
        UPDATE payments
        SET
          payment_method = 'esewa',
          payment_status = $1,
          payment_response = $2::jsonb,
          updated_at = CURRENT_TIMESTAMP
        WHERE payment_id = $3
        `,
        [
          transactionStatus,
          JSON.stringify({
            outcome,
            source: "esewa_demo",
            processedAt: new Date().toISOString(),
          }),
          payment.payment_id,
        ],
      );

      await client.query(
        `
        UPDATE bookings
        SET payment_status = 'failed'
        WHERE booking_id = $1
          AND booking_status = 'pending'
        `,
        [payment.booking_id],
      );

      result = paymentResult({
        ...payment,
        payment_status: "failed",
        payment_method: "esewa",
        booking_payment_status: "failed",
      });
    }

    await client.query("COMMIT");
    transactionStarted = false;
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("eSewa demo payment rollback error:", rollbackError);
      }
    }

    console.error("eSewa demo payment error:", error);

    return res.status(500).json({
      message: error.message || "Unable to process eSewa demo payment.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }

  if (confirmedNow) {
    const notifications = await Promise.allSettled([
      notifyBookingConfirmed(result.bookingId),
      notifyPaymentConfirmed(result.bookingId),
    ]);

    for (const notification of notifications) {
      if (notification.status === "rejected") {
        console.error("Payment notification error:", notification.reason);
      }
    }
  }

  return res.status(responseStatus).json({
    ...result,
    message:
      result.paymentStatus === "completed"
        ? "eSewa demo payment completed successfully."
        : "eSewa demo payment was not completed.",
  });
});

router.post("/mock/verify", authMiddleware, async (req, res) => {
  try {
    const { transactionUuid } = req.body || {};

    if (!validUuid(transactionUuid)) {
      return res.status(400).json({
        message: "A valid transaction UUID is required.",
      });
    }

    const payment = await getPayment(transactionUuid, req.user.user_id);

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found.",
      });
    }

    if (payment.payment_status === "pending" && !payment.is_active) {
      return res.json({
        ...paymentResult({
          ...payment,
          payment_status: "expired",
          payment_method: "esewa",
        }),
        reservationActive: false,
      });
    }

    return res.json({
      ...paymentResult(payment),
      reservationActive:
        payment.booking_status === "pending" &&
        payment.payment_status === "pending" &&
        payment.is_active,
    });
  } catch (error) {
    console.error("eSewa demo payment verification error:", error);

    return res.status(500).json({
      message: "Failed to verify eSewa demo payment.",
    });
  }
});

router.get("/:transactionUuid/status", authMiddleware, async (req, res) => {
  try {
    const { transactionUuid } = req.params;

    if (!validUuid(transactionUuid)) {
      return res.status(400).json({
        message: "Invalid transaction UUID.",
      });
    }

    const payment = await getPayment(transactionUuid, req.user.user_id);

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found.",
      });
    }

    const result = paymentResult(payment);

    if (payment.payment_status === "pending" && !payment.is_active) {
      result.paymentStatus = "expired";
    }

    return res.json({
      ...result,
      reservationActive:
        payment.booking_status === "pending" &&
        payment.payment_status === "pending" &&
        payment.is_active,
    });
  } catch (error) {
    console.error("Get eSewa demo payment status error:", error);

    return res.status(500).json({
      message: "Failed to retrieve eSewa demo payment status.",
    });
  }
});

module.exports = router;
