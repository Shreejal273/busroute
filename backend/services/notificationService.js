const pool = require("../config/database");

const NOTIFICATION_TYPES = {
  BOOKING_CONFIRMED: "booking_confirmed",
  PAYMENT_CONFIRMED: "payment_confirmed",
  DEPARTURE_REMINDER: "departure_reminder",
  BOARDING_REMINDER: "boarding_reminder",
  BUS_DELAYED: "bus_delayed",
  SCHEDULE_CHANGED: "schedule_changed",
  PICKUP_CHANGED: "pickup_changed",
  BUS_CANCELLED: "bus_cancelled",
  BOOKING_CANCELLED: "booking_cancelled",
  REFUND_PROCESSED: "refund_processed",
  SEAT_CHANGED: "seat_changed",
  SEAT_AVAILABLE: "seat_available",
  TRIP_STARTED: "trip_started",
  TRIP_ARRIVED: "trip_arrived",
  SYSTEM: "system",
  PROMOTION: "promotion",
};

const NOTIFICATION_PRIORITIES = {
  LOW: "low",
  NORMAL: "normal",
  HIGH: "high",
  CRITICAL: "critical",
};

async function createNotification({
  userId,
  bookingId = null,
  bookingLegId = null,
  scheduleId = null,
  title,
  message,
  notificationType = NOTIFICATION_TYPES.SYSTEM,
  priority = NOTIFICATION_PRIORITIES.NORMAL,
  actionUrl = null,
  metadata = null,
  expiresAt = null,
}) {
  if (!userId) {
    throw new Error("userId is required.");
  }

  if (!title) {
    throw new Error("Notification title is required.");
  }

  if (!message) {
    throw new Error("Notification message is required.");
  }

  const result = await pool.query(
    `
    INSERT INTO notifications (
      user_id,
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
      expires_at
    )
    VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      $7,
      $8,
      FALSE,
      $9,
      $10,
      $11
    )
    RETURNING *
    `,
    [
      userId,
      bookingId,
      bookingLegId,
      scheduleId,
      title,
      message,
      notificationType,
      priority,
      actionUrl,
      metadata,
      expiresAt,
    ],
  );

  return result.rows[0];
}

async function createNotificationsForUsers({
  userIds,
  bookingId = null,
  bookingLegId = null,
  scheduleId = null,
  title,
  message,
  notificationType = NOTIFICATION_TYPES.SYSTEM,
  priority = NOTIFICATION_PRIORITIES.NORMAL,
  actionUrl = null,
  metadata = null,
  expiresAt = null,
}) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return [];
  }

  const notifications = [];

  for (const userId of userIds) {
    const notification = await createNotification({
      userId,
      bookingId,
      bookingLegId,
      scheduleId,
      title,
      message,
      notificationType,
      priority,
      actionUrl,
      metadata,
      expiresAt,
    });

    notifications.push(notification);
  }

  return notifications;
}

async function getBookingLegInfo(bookingLegId) {
  const result = await pool.query(
    `
    SELECT
      bl.booking_leg_id,
      bl.booking_id,
      bl.schedule_id,
      bl.travel_date,
      bl.leg_type,
      b.user_id,
      b.booking_status,
      s.departure_time,
      s.arrival_time,
      r.origin,
      r.destination,
      bus.bus_number,
      bus.operator_name,
      bus.bus_type
    FROM booking_legs bl
    JOIN bookings b
      ON bl.booking_id = b.booking_id
    JOIN schedules s
      ON bl.schedule_id = s.schedule_id
    JOIN routes r
      ON s.route_id = r.route_id
    JOIN buses bus
      ON s.bus_id = bus.bus_id
    WHERE bl.booking_leg_id = $1
    `,
    [bookingLegId],
  );

  if (result.rows.length === 0) {
    throw new Error("Booking leg not found.");
  }

  return result.rows[0];
}

async function notifyBookingConfirmed(bookingId) {
  const result = await pool.query(
    `
    SELECT
      b.booking_id,
      b.user_id,
      b.total_fare
    FROM bookings b
    WHERE b.booking_id = $1
    `,
    [bookingId],
  );

  if (result.rows.length === 0) {
    throw new Error("Booking not found.");
  }

  const booking = result.rows[0];

  return createNotification({
    userId: booking.user_id,
    bookingId: booking.booking_id,
    title: "Booking Confirmed",
    message: `Your booking #${booking.booking_id} has been confirmed.`,
    notificationType: NOTIFICATION_TYPES.BOOKING_CONFIRMED,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/bookings/${booking.booking_id}`,
    metadata: {
      bookingId: booking.booking_id,
      totalFare: booking.total_fare,
    },
  });
}

async function notifyPaymentConfirmed(bookingId) {
  const result = await pool.query(
    `
    SELECT
      booking_id,
      user_id,
      total_fare
    FROM bookings
    WHERE booking_id = $1
    `,
    [bookingId],
  );

  if (result.rows.length === 0) {
    throw new Error("Booking not found.");
  }

  const booking = result.rows[0];

  return createNotification({
    userId: booking.user_id,
    bookingId: booking.booking_id,
    title: "Payment Successful",
    message: `Payment of Rs. ${booking.total_fare} for booking #${booking.booking_id} was successful.`,
    notificationType: NOTIFICATION_TYPES.PAYMENT_CONFIRMED,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/bookings/${booking.booking_id}`,
    metadata: {
      bookingId: booking.booking_id,
      amount: booking.total_fare,
    },
  });
}

async function notifyBookingCancelled(bookingId) {
  const result = await pool.query(
    `
    SELECT
      booking_id,
      user_id,
      total_fare
    FROM bookings
    WHERE booking_id = $1
    `,
    [bookingId],
  );

  if (result.rows.length === 0) {
    throw new Error("Booking not found.");
  }

  const booking = result.rows[0];

  return createNotification({
    userId: booking.user_id,
    bookingId: booking.booking_id,
    title: "Booking Cancelled",
    message: `Your booking #${booking.booking_id} has been cancelled.`,
    notificationType: NOTIFICATION_TYPES.BOOKING_CANCELLED,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/bookings/${booking.booking_id}`,
    metadata: {
      bookingId: booking.booking_id,
      totalFare: booking.total_fare,
    },
  });
}

async function notifyDepartureReminder(bookingLegId) {
  const leg = await getBookingLegInfo(bookingLegId);

  const legLabel = leg.leg_type === "return" ? "return trip" : "departure trip";

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Trip Reminder",
    message: `Your ${legLabel} from ${leg.origin} to ${leg.destination} is scheduled for ${leg.departure_time}.`,
    notificationType: NOTIFICATION_TYPES.DEPARTURE_REMINDER,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      legType: leg.leg_type,
      travelDate: leg.travel_date,
      origin: leg.origin,
      destination: leg.destination,
      departureTime: leg.departure_time,
    },
  });
}

async function notifyBoardingReminder(bookingLegId) {
  const leg = await getBookingLegInfo(bookingLegId);

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Boarding Reminder",
    message: `Your bus from ${leg.origin} to ${leg.destination} is departing at ${leg.departure_time}. Please be ready for boarding.`,
    notificationType: NOTIFICATION_TYPES.BOARDING_REMINDER,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      legType: leg.leg_type,
      travelDate: leg.travel_date,
      departureTime: leg.departure_time,
    },
  });
}

async function notifyBusDelay({
  bookingLegId,
  delayMinutes,
  newDepartureTime = null,
  reason = null,
}) {
  const leg = await getBookingLegInfo(bookingLegId);

  const delayText = `${delayMinutes} minute${
    Number(delayMinutes) === 1 ? "" : "s"
  }`;

  let message = `Your bus from ${leg.origin} to ${leg.destination} has been delayed by ${delayText}.`;

  if (newDepartureTime) {
    message += ` New departure time: ${newDepartureTime}.`;
  }

  if (reason) {
    message += ` Reason: ${reason}.`;
  }

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Bus Delayed",
    message,
    notificationType: NOTIFICATION_TYPES.BUS_DELAYED,
    priority: NOTIFICATION_PRIORITIES.CRITICAL,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      delayMinutes,
      newDepartureTime,
      reason,
      travelDate: leg.travel_date,
      legType: leg.leg_type,
      origin: leg.origin,
      destination: leg.destination,
    },
  });
}

async function notifyAllPassengersOfBusDelay({
  scheduleId,
  travelDate,
  delayMinutes,
  newDepartureTime = null,
  reason = null,
}) {
  const result = await pool.query(
    `
    SELECT
      bl.booking_leg_id,
      bl.booking_id,
      bl.schedule_id,
      bl.travel_date,
      bl.leg_type,
      b.user_id,
      s.departure_time,
      r.origin,
      r.destination,
      bus.bus_number
    FROM booking_legs bl
    JOIN bookings b
      ON bl.booking_id = b.booking_id
    JOIN schedules s
      ON bl.schedule_id = s.schedule_id
    JOIN routes r
      ON s.route_id = r.route_id
    JOIN buses bus
      ON s.bus_id = bus.bus_id
    WHERE bl.schedule_id = $1
      AND bl.travel_date = $2
      AND b.booking_status = 'confirmed'
    `,
    [scheduleId, travelDate],
  );

  const notifications = [];

  for (const leg of result.rows) {
    const delayText = `${delayMinutes} minute${
      Number(delayMinutes) === 1 ? "" : "s"
    }`;

    let message = `Your bus from ${leg.origin} to ${leg.destination} has been delayed by ${delayText}.`;

    if (newDepartureTime) {
      message += ` New departure time: ${newDepartureTime}.`;
    }

    if (reason) {
      message += ` Reason: ${reason}.`;
    }

    const notification = await createNotification({
      userId: leg.user_id,
      bookingId: leg.booking_id,
      bookingLegId: leg.booking_leg_id,
      scheduleId: leg.schedule_id,
      title: "Bus Delayed",
      message,
      notificationType: NOTIFICATION_TYPES.BUS_DELAYED,
      priority: NOTIFICATION_PRIORITIES.CRITICAL,
      actionUrl: `/bookings/${leg.booking_id}`,
      metadata: {
        delayMinutes,
        newDepartureTime,
        reason,
        travelDate: leg.travel_date,
        legType: leg.leg_type,
        origin: leg.origin,
        destination: leg.destination,
        busNumber: leg.bus_number,
      },
    });

    notifications.push(notification);
  }

  return notifications;
}

async function notifyScheduleChanged({
  bookingLegId,
  oldDepartureTime = null,
  newDepartureTime = null,
  oldArrivalTime = null,
  newArrivalTime = null,
  reason = null,
}) {
  const leg = await getBookingLegInfo(bookingLegId);

  let message = `Your ${leg.leg_type} trip from ${leg.origin} to ${leg.destination} has a schedule change.`;

  if (newDepartureTime) {
    message += ` New departure time: ${newDepartureTime}.`;
  }

  if (newArrivalTime) {
    message += ` New arrival time: ${newArrivalTime}.`;
  }

  if (reason) {
    message += ` Reason: ${reason}.`;
  }

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Schedule Changed",
    message,
    notificationType: NOTIFICATION_TYPES.SCHEDULE_CHANGED,
    priority: NOTIFICATION_PRIORITIES.CRITICAL,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      oldDepartureTime,
      newDepartureTime,
      oldArrivalTime,
      newArrivalTime,
      reason,
      travelDate: leg.travel_date,
      legType: leg.leg_type,
    },
  });
}

async function notifyPickupChanged({
  bookingLegId,
  oldPickupPoint = null,
  newPickupPoint,
  newPickupTime = null,
}) {
  const leg = await getBookingLegInfo(bookingLegId);

  let message = `Your pickup point for the ${leg.leg_type} trip from ${leg.origin} to ${leg.destination} has changed.`;

  if (newPickupPoint) {
    message += ` New pickup point: ${newPickupPoint}.`;
  }

  if (newPickupTime) {
    message += ` Pickup time: ${newPickupTime}.`;
  }

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Pickup Point Changed",
    message,
    notificationType: NOTIFICATION_TYPES.PICKUP_CHANGED,
    priority: NOTIFICATION_PRIORITIES.CRITICAL,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      oldPickupPoint,
      newPickupPoint,
      newPickupTime,
      travelDate: leg.travel_date,
      legType: leg.leg_type,
    },
  });
}

async function notifyBusCancelled({ bookingLegId, reason = null }) {
  const leg = await getBookingLegInfo(bookingLegId);

  let message = `Your ${leg.leg_type} bus from ${leg.origin} to ${leg.destination} has been cancelled.`;

  if (reason) {
    message += ` Reason: ${reason}.`;
  }

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Bus Cancelled",
    message,
    notificationType: NOTIFICATION_TYPES.BUS_CANCELLED,
    priority: NOTIFICATION_PRIORITIES.CRITICAL,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      reason,
      travelDate: leg.travel_date,
      legType: leg.leg_type,
      origin: leg.origin,
      destination: leg.destination,
    },
  });
}

async function notifySeatChanged({
  bookingLegId,
  oldSeatNumber,
  newSeatNumber,
}) {
  const leg = await getBookingLegInfo(bookingLegId);

  return createNotification({
    userId: leg.user_id,
    bookingId: leg.booking_id,
    bookingLegId: leg.booking_leg_id,
    scheduleId: leg.schedule_id,
    title: "Seat Changed",
    message: `Your seat for the ${leg.leg_type} trip has changed from ${oldSeatNumber} to ${newSeatNumber}.`,
    notificationType: NOTIFICATION_TYPES.SEAT_CHANGED,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/bookings/${leg.booking_id}`,
    metadata: {
      oldSeatNumber,
      newSeatNumber,
      travelDate: leg.travel_date,
      legType: leg.leg_type,
    },
  });
}

async function notifySeatAvailable({
  userId,
  scheduleId,
  travelDate,
  seatNumber,
  waitlistId = null,
}) {
  const result = await pool.query(
    `
    SELECT
      s.schedule_id,
      s.travel_date,
      s.departure_time,
      s.arrival_time,
      r.origin,
      r.destination,
      bus.bus_number,
      bus.operator_name
    FROM schedules s
    JOIN routes r
      ON s.route_id = r.route_id
    JOIN buses bus
      ON s.bus_id = bus.bus_id
    WHERE s.schedule_id = $1
      AND s.travel_date = $2::date
    `,
    [scheduleId, travelDate],
  );

  if (result.rows.length === 0) {
    throw new Error("Schedule not found.");
  }

  const schedule = result.rows[0];

  return createNotification({
    userId,
    scheduleId,
    title: "Seat Available",
    message: `Seat ${seatNumber} is now available for ${schedule.origin} to ${schedule.destination} on ${schedule.travel_date}.`,
    notificationType: NOTIFICATION_TYPES.SEAT_AVAILABLE,
    priority: NOTIFICATION_PRIORITIES.HIGH,
    actionUrl: `/seat-selection?scheduleId=${schedule.schedule_id}&travelDate=${schedule.travel_date}`,
    metadata: {
      waitlistId,
      scheduleId,
      travelDate: schedule.travel_date,
      seatNumber,
      origin: schedule.origin,
      destination: schedule.destination,
      departureTime: schedule.departure_time,
      arrivalTime: schedule.arrival_time,
      busNumber: schedule.bus_number,
      operatorName: schedule.operator_name,
    },
  });
}

module.exports = {
  NOTIFICATION_TYPES,
  NOTIFICATION_PRIORITIES,
  createNotification,
  createNotificationsForUsers,
  getBookingLegInfo,
  notifyBookingConfirmed,
  notifyPaymentConfirmed,
  notifyBookingCancelled,
  notifyDepartureReminder,
  notifyBoardingReminder,
  notifyBusDelay,
  notifyAllPassengersOfBusDelay,
  notifyScheduleChanged,
  notifyPickupChanged,
  notifyBusCancelled,
  notifySeatChanged,
  notifySeatAvailable,
};
