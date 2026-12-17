const express = require("express");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

const {
  notifyBookingConfirmed,
  notifyPaymentConfirmed,
  notifyBookingCancelled,
  notifySeatAvailable,
} = require("../services/notificationService");

const router = express.Router();

router.get("/booked-seats/:scheduleId", async (req, res) => {
  try {
    const { scheduleId } = req.params;
    const { travelDate } = req.query;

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

    const result = await pool.query(
      `
      SELECT
        bs.seat_number
      FROM booking_seats bs
      JOIN booking_legs bl
        ON bs.booking_leg_id = bl.booking_leg_id
      JOIN bookings b
        ON bl.booking_id = b.booking_id
      WHERE bl.schedule_id = $1
        AND bl.travel_date = $2::date
        AND b.booking_status = 'confirmed'
      ORDER BY bs.seat_number::integer ASC
      `,
      [scheduleId, travelDate],
    );

    const bookedSeats = result.rows.map((row) => Number(row.seat_number));

    return res.json({
      scheduleId: Number(scheduleId),
      travelDate,
      bookedSeats,
    });
  } catch (error) {
    console.error("Booked seats error:", error);

    return res.status(500).json({
      message: "Failed to fetch booked seats.",
    });
  }
});

router.get("/my", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        b.booking_id,
        b.total_fare,
        b.booking_status,
        b.payment_status,
        b.payment_method,
        b.booking_date,
        b.passenger_name,
        b.passenger_mobile,
        b.passenger_email,

        COALESCE(
          json_agg(
            json_build_object(
              'booking_leg_id', bl.booking_leg_id,
              'leg_type', bl.leg_type,
              'schedule_id', bl.schedule_id,
              'travel_date', bl.travel_date,

              'pickup_stop_id', bl.pickup_stop_id,
              'pickup_point', bl.pickup_point,
              'pickup_time', bl.pickup_time,

              'dropoff_stop_id', bl.dropoff_stop_id,
              'dropoff_point', bl.dropoff_point,
              'dropoff_time', bl.dropoff_time,

              'fare', bl.fare,

              'bus_number', bu.bus_number,
              'operator_name', bu.operator_name,
              'bus_type', bu.bus_type,

              'origin', r.origin,
              'destination', r.destination,

              'departure_time', s.departure_time,
              'arrival_time', s.arrival_time,

              'seats',
                COALESCE(
                  (
                    SELECT json_agg(
                      bs.seat_number::integer
                      ORDER BY bs.seat_number::integer
                    )
                    FROM booking_seats bs
                    WHERE bs.booking_leg_id = bl.booking_leg_id
                  ),
                  '[]'::json
                )
            )
            ORDER BY
              CASE
                WHEN bl.leg_type = 'departure' THEN 1
                WHEN bl.leg_type = 'return' THEN 2
                ELSE 3
              END,
              bl.booking_leg_id
          )
          FILTER (WHERE bl.booking_leg_id IS NOT NULL),
          '[]'::json
        ) AS legs

      FROM bookings b

      LEFT JOIN booking_legs bl
        ON b.booking_id = bl.booking_id

      LEFT JOIN schedules s
        ON bl.schedule_id = s.schedule_id

      LEFT JOIN buses bu
        ON s.bus_id = bu.bus_id

      LEFT JOIN routes r
        ON s.route_id = r.route_id

      WHERE b.user_id = $1

      GROUP BY
        b.booking_id,
        b.total_fare,
        b.booking_status,
        b.payment_status,
        b.payment_method,
        b.booking_date,
        b.passenger_name,
        b.passenger_mobile,
        b.passenger_email

      ORDER BY
        b.booking_date DESC,
        b.booking_id DESC
      `,
      [req.user.user_id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("My bookings error:", error);

    return res.status(500).json({
      message: "Failed to fetch bookings.",
    });
  }
});

router.post("/waitlist", authMiddleware, async (req, res) => {
  try {
    const { scheduleId, travelDate, seatNumber = null } = req.body;

    if (!scheduleId || !travelDate) {
      return res.status(400).json({
        message: "Schedule and travel date are required.",
      });
    }

    if (
      seatNumber !== null &&
      (!Number.isInteger(Number(seatNumber)) || Number(seatNumber) <= 0)
    ) {
      return res.status(400).json({
        message: "Invalid seat number.",
      });
    }

    const scheduleResult = await pool.query(
      `
      SELECT
        schedule_id,
        travel_date,
        status
      FROM schedules
      WHERE schedule_id = $1
        AND travel_date = $2::date
      `,
      [scheduleId, travelDate],
    );

    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({
        message: "Schedule not found for the selected date.",
      });
    }

    const normalizedSeat = seatNumber === null ? null : Number(seatNumber);

    const existingResult = await pool.query(
      `
      SELECT waitlist_id
      FROM booking_waitlist
      WHERE user_id = $1
        AND schedule_id = $2
        AND travel_date = $3::date
        AND (
          seat_number = $4
          OR ($4 IS NULL AND seat_number IS NULL)
        )
        AND status = 'waiting'
      `,
      [req.user.user_id, scheduleId, travelDate, normalizedSeat],
    );

    if (existingResult.rows.length > 0) {
      return res.status(409).json({
        message: "You are already on the waitlist for this seat.",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO booking_waitlist (
        user_id,
        schedule_id,
        travel_date,
        seat_number,
        status
      )
      VALUES (
        $1,
        $2,
        $3::date,
        $4,
        'waiting'
      )
      RETURNING
        waitlist_id,
        user_id,
        schedule_id,
        travel_date,
        seat_number,
        status,
        created_at
      `,
      [req.user.user_id, scheduleId, travelDate, normalizedSeat],
    );

    return res.status(201).json({
      message: "Added to waitlist successfully.",
      waitlist: result.rows[0],
    });
  } catch (error) {
    console.error("Join waitlist error:", error);

    return res.status(500).json({
      message: "Failed to join waitlist.",
    });
  }
});

router.get("/waitlist/my", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        w.waitlist_id,
        w.schedule_id,
        w.travel_date,
        w.seat_number,
        w.status,
        w.created_at,

        r.origin,
        r.destination,

        s.departure_time,
        s.arrival_time,

        b.bus_number,
        b.operator_name

      FROM booking_waitlist w

      JOIN schedules s
        ON w.schedule_id = s.schedule_id

      JOIN routes r
        ON s.route_id = r.route_id

      JOIN buses b
        ON s.bus_id = b.bus_id

      WHERE w.user_id = $1

      ORDER BY w.created_at DESC
      `,
      [req.user.user_id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("Get waitlist error:", error);

    return res.status(500).json({
      message: "Failed to fetch waitlist.",
    });
  }
});

router.get("/:bookingId", authMiddleware, async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!Number.isInteger(Number(bookingId)) || Number(bookingId) <= 0) {
      return res.status(400).json({
        message: "Invalid booking ID.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        b.booking_id,
        b.user_id,
        b.total_fare,
        b.booking_status,
        b.payment_status,
        b.payment_method,
        b.booking_date,

        b.passenger_name,
        b.passenger_mobile,
        b.passenger_email,

        u.first_name,
        u.last_name,
        u.username,
        u.mobile,

        COALESCE(
          json_agg(
            json_build_object(
              'booking_leg_id', bl.booking_leg_id,
              'leg_type', bl.leg_type,
              'schedule_id', bl.schedule_id,
              'travel_date', bl.travel_date,

              'pickup_stop_id', bl.pickup_stop_id,
              'pickup_point', bl.pickup_point,
              'pickup_time', bl.pickup_time,

              'dropoff_stop_id', bl.dropoff_stop_id,
              'dropoff_point', bl.dropoff_point,
              'dropoff_time', bl.dropoff_time,

              'fare', bl.fare,

              'bus', json_build_object(
                'bus_id', bu.bus_id,
                'bus_number', bu.bus_number,
                'operator_name', bu.operator_name,
                'bus_type', bu.bus_type,
                'total_seats', bu.total_seats
              ),

              'route', json_build_object(
                'route_id', r.route_id,
                'origin', r.origin,
                'destination', r.destination,
                'distance_km', r.distance_km
              ),

              'schedule', json_build_object(
                'schedule_id', s.schedule_id,
                'departure_time', s.departure_time,
                'arrival_time', s.arrival_time,
                'fare', s.fare
              ),

              'seats',
                COALESCE(
                  (
                    SELECT json_agg(
                      bs.seat_number::integer
                      ORDER BY bs.seat_number::integer
                    )
                    FROM booking_seats bs
                    WHERE bs.booking_leg_id = bl.booking_leg_id
                  ),
                  '[]'::json
                )
            )
            ORDER BY
              CASE
                WHEN bl.leg_type = 'departure' THEN 1
                WHEN bl.leg_type = 'return' THEN 2
                ELSE 3
              END,
              bl.booking_leg_id
          )
          FILTER (WHERE bl.booking_leg_id IS NOT NULL),
          '[]'::json
        ) AS legs

      FROM bookings b

      JOIN users u
        ON b.user_id = u.user_id

      LEFT JOIN booking_legs bl
        ON b.booking_id = bl.booking_id

      LEFT JOIN schedules s
        ON bl.schedule_id = s.schedule_id

      LEFT JOIN buses bu
        ON s.bus_id = bu.bus_id

      LEFT JOIN routes r
        ON s.route_id = r.route_id

      WHERE b.booking_id = $1
        AND b.user_id = $2

      GROUP BY
        b.booking_id,
        b.user_id,
        b.total_fare,
        b.booking_status,
        b.payment_status,
        b.payment_method,
        b.booking_date,
        b.passenger_name,
        b.passenger_mobile,
        b.passenger_email,
        u.first_name,
        u.last_name,
        u.username,
        u.mobile
      `,
      [Number(bookingId), req.user.user_id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    const booking = result.rows[0];

    const legs = Array.isArray(booking.legs)
      ? booking.legs.map((leg) => ({
          ...leg,

          fare: Number(leg.fare) || 0,

          schedule: leg.schedule
            ? {
                ...leg.schedule,
                schedule_id: leg.schedule.schedule_id
                  ? Number(leg.schedule.schedule_id)
                  : leg.schedule.schedule_id,
                fare: Number(leg.schedule.fare) || 0,
              }
            : null,

          bus: leg.bus
            ? {
                ...leg.bus,
                bus_id: leg.bus.bus_id
                  ? Number(leg.bus.bus_id)
                  : leg.bus.bus_id,
                total_seats: leg.bus.total_seats
                  ? Number(leg.bus.total_seats)
                  : leg.bus.total_seats,
              }
            : null,

          route: leg.route
            ? {
                ...leg.route,
                route_id: leg.route.route_id
                  ? Number(leg.route.route_id)
                  : leg.route.route_id,
                distance_km: leg.route.distance_km
                  ? Number(leg.route.distance_km)
                  : leg.route.distance_km,
              }
            : null,

          seats: Array.isArray(leg.seats)
            ? leg.seats
                .map((seat) => Number(seat))
                .filter((seat) => Number.isFinite(seat))
            : [],
        }))
      : [];

    const departureLeg =
      legs.find((leg) => leg.leg_type === "departure") || null;

    const returnLeg = legs.find((leg) => leg.leg_type === "return") || null;

    const passengerName =
      booking.passenger_name ||
      `${booking.first_name || ""} ${booking.last_name || ""}`.trim() ||
      booking.username ||
      "";

    const passengerMobile = booking.passenger_mobile || booking.mobile || "";

    const passengerEmail = booking.passenger_email || "";

    return res.json({
      bookingId: Number(booking.booking_id),
      booking_id: Number(booking.booking_id),

      bookingStatus: booking.booking_status,
      booking_status: booking.booking_status,

      totalFare: Number(booking.total_fare) || 0,
      total_fare: Number(booking.total_fare) || 0,

      bookingDate: booking.booking_date,
      booking_date: booking.booking_date,

      passenger_name: passengerName,
      passenger_mobile: passengerMobile,
      passenger_email: passengerEmail,

      passengerName,
      passengerMobile,
      passengerEmail,

      passenger: {
        userId: Number(booking.user_id),
        firstName: booking.first_name || "",
        lastName: booking.last_name || "",
        fullName: passengerName,
        username: booking.username || "",
        mobile: passengerMobile,
        mobileNumber: passengerMobile,
        email: passengerEmail,
        emailAddress: passengerEmail,
      },

      payment: {
        status: booking.payment_status || "",
        method: booking.payment_method || "",
      },

      payment_status: booking.payment_status || "",
      payment_method: booking.payment_method || "",

      tripType: returnLeg ? "roundtrip" : "oneway",

      departure: departureLeg,

      return: returnLeg,

      legs,
    });
  } catch (error) {
    console.error("Get booking details error:", error);

    return res.status(500).json({
      message: "Failed to fetch booking details.",
    });
  }
});

router.post("/", authMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    let {
      tripType,
      legs,
      paymentMethod,
      scheduleId,
      travelDate,
      selectedSeats,
      totalFare,
      pickupStopId,
      dropoffStopId,
      passenger = {},
    } = req.body;

    if (!Array.isArray(legs)) {
      if (
        scheduleId &&
        travelDate &&
        Array.isArray(selectedSeats) &&
        selectedSeats.length > 0
      ) {
        legs = [
          {
            legType: "departure",
            scheduleId,
            travelDate,
            selectedSeats,
            pickupStopId,
            dropoffStopId,
          },
        ];

        tripType = "oneway";
      } else {
        return res.status(400).json({
          message: "Booking legs are required.",
        });
      }
    }

    if (!tripType) {
      tripType = legs.length === 2 ? "roundtrip" : "oneway";
    }

    tripType = String(tripType).toLowerCase();

    if (tripType === "round-trip") {
      tripType = "roundtrip";
    }

    if (!["oneway", "roundtrip"].includes(tripType)) {
      return res.status(400).json({
        message: "Invalid trip type.",
      });
    }

    if (tripType === "oneway" && legs.length !== 1) {
      return res.status(400).json({
        message: "One-way booking must contain exactly one leg.",
      });
    }

    if (tripType === "roundtrip" && legs.length !== 2) {
      return res.status(400).json({
        message: "Round-trip booking must contain exactly two legs.",
      });
    }

    legs = legs.map((leg, index) => ({
      ...leg,
      legType:
        leg.legType ||
        (tripType === "roundtrip"
          ? index === 0
            ? "departure"
            : "return"
          : "departure"),
    }));

    const legTypes = legs.map((leg) => leg.legType);

    if (!legTypes.includes("departure")) {
      return res.status(400).json({
        message: "Departure leg is required.",
      });
    }

    if (tripType === "roundtrip" && !legTypes.includes("return")) {
      return res.status(400).json({
        message: "Return leg is required for round-trip bookings.",
      });
    }

    if (new Set(legTypes).size !== legTypes.length) {
      return res.status(400).json({
        message: "Duplicate booking leg type.",
      });
    }

    for (const leg of legs) {
      if (!["departure", "return"].includes(leg.legType)) {
        return res.status(400).json({
          message: "Invalid booking leg type.",
        });
      }

      if (!leg.scheduleId) {
        return res.status(400).json({
          message: "Schedule ID is required for every leg.",
        });
      }

      if (!leg.travelDate) {
        return res.status(400).json({
          message: "Travel date is required for every leg.",
        });
      }

      if (!Array.isArray(leg.selectedSeats) || leg.selectedSeats.length === 0) {
        return res.status(400).json({
          message: "At least one seat is required for every leg.",
        });
      }

      if (!leg.pickupStopId) {
        return res.status(400).json({
          message: "Pickup point is required for every leg.",
        });
      }

      if (!leg.dropoffStopId) {
        return res.status(400).json({
          message: "Drop-off point is required for every leg.",
        });
      }
    }

    const normalizedPaymentMethod = paymentMethod
      ? String(paymentMethod).trim().toLowerCase()
      : "cash";

    const passengerName =
      passenger?.name?.trim() || passenger?.fullName?.trim() || "";

    const passengerMobile =
      passenger?.mobile?.trim() || passenger?.mobileNumber?.trim() || "";

    const passengerEmail =
      passenger?.email?.trim() || passenger?.emailAddress?.trim() || "";

    const userResult = await client.query(
      `
      SELECT email
      FROM users
      WHERE user_id = $1
      `,
      [req.user.user_id],
    );

    const accountEmail = String(userResult.rows[0]?.email || "")
      .trim()
      .toLowerCase();

    const finalPassengerEmail = passengerEmail || accountEmail;

    await client.query("BEGIN");

    const preparedLegs = [];

    for (const leg of legs) {
      const uniqueSeats = [
        ...new Set(
          leg.selectedSeats
            .map((seat) => Number(seat))
            .filter((seat) => Number.isInteger(seat) && seat > 0),
        ),
      ];

      if (uniqueSeats.length === 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message: "Invalid seat selection.",
        });
      }

      await client.query(
        `
        SELECT pg_advisory_xact_lock(
          hashtext($1)
        )
        `,
        [`${leg.scheduleId}:${leg.travelDate}`],
      );

      const scheduleResult = await client.query(
        `
          SELECT
            s.schedule_id,
            s.travel_date,
            s.departure_time,
            s.arrival_time,
            s.fare,
            s.status,

            b.bus_id,
            b.bus_number,
            b.total_seats

          FROM schedules s

          JOIN buses b
            ON s.bus_id = b.bus_id

          WHERE s.schedule_id = $1
            AND s.travel_date = $2::date

          FOR UPDATE
          `,
        [leg.scheduleId, leg.travelDate],
      );

      if (scheduleResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          message: `Schedule ${leg.scheduleId} is not available for ${leg.travelDate}.`,
        });
      }

      const schedule = scheduleResult.rows[0];

      if (
        schedule.status &&
        String(schedule.status).toLowerCase() !== "scheduled"
      ) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          message: "This schedule is not available for booking.",
        });
      }

      const totalSeats = Number(schedule.total_seats);

      const invalidSeats = uniqueSeats.filter((seat) => seat > totalSeats);

      if (invalidSeats.length > 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message: "One or more selected seats are invalid.",
          invalidSeats,
          totalSeats,
        });
      }

      const pickupResult = await client.query(
        `
          SELECT
            stop_id,
            stop_name,
            stop_time,
            address

          FROM schedule_stops

          WHERE stop_id = $1
            AND schedule_id = $2
            AND stop_type = 'pickup'
          `,
        [leg.pickupStopId, leg.scheduleId],
      );

      if (pickupResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message:
            "The selected pickup point is not available for this schedule.",
        });
      }

      const dropoffResult = await client.query(
        `
          SELECT
            stop_id,
            stop_name,
            stop_time,
            address

          FROM schedule_stops

          WHERE stop_id = $1
            AND schedule_id = $2
            AND stop_type = 'dropoff'
          `,
        [leg.dropoffStopId, leg.scheduleId],
      );

      if (dropoffResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message:
            "The selected drop-off point is not available for this schedule.",
        });
      }

      const existingSeatsResult = await client.query(
        `
          SELECT
            bs.seat_number

          FROM booking_seats bs

          JOIN booking_legs bl
            ON bs.booking_leg_id = bl.booking_leg_id

          JOIN bookings b
            ON bl.booking_id = b.booking_id

          WHERE bl.schedule_id = $1
            AND bl.travel_date = $2::date
            AND b.booking_status = 'confirmed'
          `,
        [leg.scheduleId, leg.travelDate],
      );

      const bookedSeats = existingSeatsResult.rows.map((row) =>
        Number(row.seat_number),
      );

      const alreadyBooked = uniqueSeats.filter((seat) =>
        bookedSeats.includes(seat),
      );

      if (alreadyBooked.length > 0) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          message: "Some selected seats are already booked.",
          bookedSeats: alreadyBooked,
        });
      }

      const farePerSeat = Number(schedule.fare);

      if (!Number.isFinite(farePerSeat) || farePerSeat < 0) {
        await client.query("ROLLBACK");

        return res.status(500).json({
          message: "Invalid fare configured for this schedule.",
        });
      }

      const legFare = farePerSeat * uniqueSeats.length;

      preparedLegs.push({
        ...leg,
        scheduleId: Number(leg.scheduleId),
        selectedSeats: uniqueSeats,
        farePerSeat,
        fare: legFare,
        pickup: pickupResult.rows[0],
        dropoff: dropoffResult.rows[0],
        schedule,
      });
    }

    const calculatedTotalFare = preparedLegs.reduce(
      (total, leg) => total + Number(leg.fare),
      0,
    );

    const departureLeg = preparedLegs.find(
      (leg) => leg.legType === "departure",
    );

    if (!departureLeg) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Departure leg is required.",
      });
    }

    const bookingResult = await client.query(
      `
        INSERT INTO bookings
        (
          user_id,
          schedule_id,
          travel_date,
          total_fare,
          booking_status,
          payment_status,
          payment_method,
          pickup_point,
          pickup_time,
          dropoff_point,
          dropoff_time,
          passenger_name,
          passenger_mobile,
          passenger_email
        )

        VALUES
        (
          $1,
          $2,
          $3::date,
          $4,
          'confirmed',
          'paid',
          $5,
          $6,
          $7,
          $8,
          $9,
          $10,
          $11,
          $12
        )

        RETURNING booking_id
        `,
      [
        req.user.user_id,
        departureLeg.scheduleId,
        departureLeg.travelDate,
        calculatedTotalFare,
        normalizedPaymentMethod,
        departureLeg.pickup.stop_name,
        departureLeg.pickup.stop_time,
        departureLeg.dropoff.stop_name,
        departureLeg.dropoff.stop_time,
        passengerName,
        passengerMobile,
        finalPassengerEmail,
      ],
    );

    const bookingId = bookingResult.rows[0].booking_id;

    const createdLegs = [];

    for (const leg of preparedLegs) {
      const legResult = await client.query(
        `
          INSERT INTO booking_legs
          (
            booking_id,
            leg_type,
            schedule_id,
            travel_date,
            pickup_stop_id,
            dropoff_stop_id,
            pickup_point,
            pickup_time,
            dropoff_point,
            dropoff_time,
            fare
          )

          VALUES
          (
            $1,
            $2,
            $3,
            $4::date,
            $5,
            $6,
            $7,
            $8,
            $9,
            $10,
            $11
          )

          RETURNING booking_leg_id
          `,
        [
          bookingId,
          leg.legType,
          leg.scheduleId,
          leg.travelDate,
          leg.pickup.stop_id,
          leg.dropoff.stop_id,
          leg.pickup.stop_name,
          leg.pickup.stop_time,
          leg.dropoff.stop_name,
          leg.dropoff.stop_time,
          leg.fare,
        ],
      );

      const bookingLegId = legResult.rows[0].booking_leg_id;

      for (const seat of leg.selectedSeats) {
        await client.query(
          `
          INSERT INTO booking_seats
          (
            booking_id,
            booking_leg_id,
            seat_number
          )

          VALUES
          (
            $1,
            $2,
            $3
          )
          `,
          [bookingId, bookingLegId, seat],
        );
      }

      createdLegs.push({
        bookingLegId: Number(bookingLegId),
        legType: leg.legType,
        scheduleId: Number(leg.scheduleId),
        travelDate: leg.travelDate,
        selectedSeats: leg.selectedSeats,
        fare: Number(leg.fare),
      });
    }

    await client.query("COMMIT");

    try {
      await notifyBookingConfirmed(bookingId);

      await notifyPaymentConfirmed(bookingId);
    } catch (notificationError) {
      console.error("Booking notification error:", notificationError);
    }

    return res.status(201).json({
      message: "Booking created successfully.",
      bookingId: Number(bookingId),
      tripType,
      totalFare: Number(calculatedTotalFare),
      paymentMethod: normalizedPaymentMethod,
      legs: createdLegs,
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback error:", rollbackError);
    }

    console.error("========================================");
    console.error("BOOKING ERROR:", error);
    console.error("MESSAGE:", error.message);
    console.error("CODE:", error.code);
    console.error("DETAIL:", error.detail);
    console.error("HINT:", error.hint);
    console.error("========================================");

    return res.status(500).json({
      message: "Failed to create booking.",
    });
  } finally {
    client.release();
  }
});

router.patch("/:bookingId/cancel", authMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    const { bookingId } = req.params;

    if (!Number.isInteger(Number(bookingId)) || Number(bookingId) <= 0) {
      return res.status(400).json({
        message: "Invalid booking ID.",
      });
    }

    await client.query("BEGIN");

    const bookingResult = await client.query(
      `
          SELECT
            booking_id,
            user_id,
            booking_status

          FROM bookings

          WHERE booking_id = $1
            AND user_id = $2

          FOR UPDATE
          `,
      [bookingId, req.user.user_id],
    );

    if (bookingResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    const booking = bookingResult.rows[0];

    if (booking.booking_status !== "confirmed") {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Booking not found or already cancelled.",
      });
    }

    const releasedSeatsResult = await client.query(
      `
          SELECT
            bl.booking_leg_id,
            bl.leg_type,
            bl.schedule_id,
            bl.travel_date,
            bs.seat_number

          FROM booking_legs bl

          JOIN booking_seats bs
            ON bs.booking_leg_id = bl.booking_leg_id

          WHERE bl.booking_id = $1

          ORDER BY
            CASE
              WHEN bl.leg_type = 'departure' THEN 1
              WHEN bl.leg_type = 'return' THEN 2
              ELSE 3
            END,
            bs.seat_number::integer
          `,
      [bookingId],
    );

    await client.query(
      `
        UPDATE bookings

        SET booking_status = 'cancelled'

        WHERE booking_id = $1
        `,
      [bookingId],
    );

    await client.query("COMMIT");

    try {
      await notifyBookingCancelled(bookingId);
    } catch (notificationError) {
      console.error("Cancellation notification error:", notificationError);
    }

    for (const seat of releasedSeatsResult.rows) {
      try {
        const waitlistResult = await pool.query(
          `
              SELECT
                waitlist_id,
                user_id

              FROM booking_waitlist

              WHERE schedule_id = $1
                AND travel_date = $2::date
                AND seat_number = $3
                AND status = 'waiting'

              ORDER BY
                created_at ASC,
                waitlist_id ASC

              LIMIT 1
              `,
          [seat.schedule_id, seat.travel_date, Number(seat.seat_number)],
        );

        if (waitlistResult.rows.length === 0) {
          continue;
        }

        const waiter = waitlistResult.rows[0];

        await notifySeatAvailable({
          userId: waiter.user_id,
          scheduleId: seat.schedule_id,
          travelDate: seat.travel_date,
          seatNumber: Number(seat.seat_number),
          waitlistId: waiter.waitlist_id,
        });

        await pool.query(
          `
            UPDATE booking_waitlist

            SET status = 'notified'

            WHERE waitlist_id = $1
              AND status = 'waiting'
            `,
          [waiter.waitlist_id],
        );
      } catch (waitlistError) {
        console.error("Seat availability notification error:", waitlistError);
      }
    }

    return res.json({
      message: "Booking cancelled successfully.",
      bookingId: Number(bookingId),
      releasedSeats: releasedSeatsResult.rows.map((row) => ({
        bookingLegId: Number(row.booking_leg_id),
        legType: row.leg_type,
        scheduleId: Number(row.schedule_id),
        travelDate: row.travel_date,
        seatNumber: Number(row.seat_number),
      })),
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Rollback error:", rollbackError);
    }

    console.error("Cancel booking error:", error);

    return res.status(500).json({
      message: "Failed to cancel booking.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
