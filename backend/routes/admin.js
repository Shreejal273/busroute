const express = require("express");
const pool = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

/* =========================
   DRIVER TRIP STATUS
========================= */

router.get("/trip-status", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        da.assignment_id,
        da.schedule_id,
        da.driver_id,
        da.status AS assignment_status,
        s.travel_date,
        s.departure_time,
        s.arrival_time,
        b.bus_number,
        r.origin,
        r.destination,
        u.first_name || ' ' || u.last_name AS driver_name,
        u.username,
        COALESCE(dto.status, 'not_started') AS operation_status,
        dto.started_at,
        dto.completed_at
      FROM driver_assignments da
      INNER JOIN schedules s ON s.schedule_id = da.schedule_id
      INNER JOIN buses b ON b.bus_id = s.bus_id
      INNER JOIN routes r ON r.route_id = s.route_id
      INNER JOIN users u ON u.user_id = da.driver_id
      LEFT JOIN driver_trip_operations dto
        ON dto.assignment_id = da.assignment_id
      WHERE da.status = 'active'
      ORDER BY s.travel_date DESC, s.departure_time DESC, da.assignment_id DESC
    `);

    return res.json(result.rows);
  } catch (error) {
    console.error("Admin trip status error:", error);
    return res.status(500).json({
      message: "Failed to fetch driver trip statuses.",
    });
  }
});

/* =========================
   DASHBOARD
========================= */

router.get("/dashboard", async (req, res) => {
  try {
    const statsResult = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM buses) AS total_buses,
        (SELECT COUNT(*) FROM routes) AS active_routes,
        (
          SELECT COUNT(*)
          FROM schedules
          WHERE departure_time >= CURRENT_TIME
        ) AS upcoming_schedules,
        (SELECT COUNT(*) FROM bookings) AS total_bookings,
        (SELECT COUNT(*) FROM users) AS registered_users
    `);

    const recentBookingsResult = await pool.query(`
      SELECT
        bk.booking_id,
        bk.travel_date,
        bk.total_fare,
        bk.booking_status,
        bk.payment_status,
        bk.payment_method,
        bk.booking_date,
        u.first_name,
        u.last_name,
        u.username,
        b.bus_number,
        b.bus_type,
        r.origin,
        r.destination,
        s.departure_time,
        s.arrival_time,
        s.fare
      FROM bookings bk
      INNER JOIN users u ON bk.user_id = u.user_id
      INNER JOIN schedules s ON bk.schedule_id = s.schedule_id
      INNER JOIN buses b ON s.bus_id = b.bus_id
      INNER JOIN routes r ON s.route_id = r.route_id
      ORDER BY bk.booking_date DESC
      LIMIT 5
    `);

    const upcomingSchedulesResult = await pool.query(`
      SELECT
        s.schedule_id,
        s.departure_time,
        s.arrival_time,
        s.fare,
        b.bus_number,
        b.bus_type,
        r.origin,
        r.destination
      FROM schedules s
      INNER JOIN buses b ON s.bus_id = b.bus_id
      INNER JOIN routes r ON s.route_id = r.route_id
      WHERE s.departure_time >= CURRENT_TIME
      ORDER BY s.departure_time ASC
      LIMIT 5
    `);

    const stats = statsResult.rows[0];

    return res.json({
      stats: {
        total_buses: Number(stats.total_buses),
        active_routes: Number(stats.active_routes),
        upcoming_schedules: Number(stats.upcoming_schedules),
        total_bookings: Number(stats.total_bookings),
        registered_users: Number(stats.registered_users),
      },
      recentBookings: recentBookingsResult.rows,
      upcomingSchedules: upcomingSchedulesResult.rows,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      message: "Failed to fetch dashboard data.",
    });
  }
});

/* =========================
   ADMIN BOOKINGS
========================= */

router.get("/bookings", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        bk.booking_id,
        bk.user_id,
        bk.travel_date,
        bk.total_fare,
        bk.booking_status,
        bk.payment_status,
        bk.payment_method,
        bk.booking_date,
        u.first_name,
        u.last_name,
        u.username,
        u.mobile,
        COALESCE(
          (
            SELECT json_agg(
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
                'bus_id', b.bus_id,
                'bus_number', b.bus_number,
                'operator_name', b.operator_name,
                'bus_type', b.bus_type,
                'route_id', r.route_id,
                'origin', r.origin,
                'destination', r.destination,
                'departure_time', s.departure_time,
                'arrival_time', s.arrival_time,
                'seats',
                  COALESCE(
                    (
                      SELECT json_agg(
                        bs.seat_number
                        ORDER BY bs.seat_number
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
                bl.travel_date,
                bl.booking_leg_id
            )
            FROM booking_legs bl
            INNER JOIN schedules s ON bl.schedule_id = s.schedule_id
            INNER JOIN buses b ON s.bus_id = b.bus_id
            INNER JOIN routes r ON s.route_id = r.route_id
            WHERE bl.booking_id = bk.booking_id
          ),
          '[]'::json
        ) AS legs
      FROM bookings bk
      INNER JOIN users u ON bk.user_id = u.user_id
      ORDER BY bk.booking_date DESC
    `);

    const bookings = result.rows.map((booking) => {
      const legs = Array.isArray(booking.legs) ? booking.legs : [];

      return {
        ...booking,
        booking_id: Number(booking.booking_id),
        user_id: Number(booking.user_id),
        total_fare: Number(booking.total_fare) || 0,
        trip_type: legs.length === 2 ? "roundtrip" : "oneway",
        legs: legs.map((leg) => ({
          ...leg,
          booking_leg_id: Number(leg.booking_leg_id),
          schedule_id: Number(leg.schedule_id),
          pickup_stop_id: leg.pickup_stop_id
            ? Number(leg.pickup_stop_id)
            : null,
          dropoff_stop_id: leg.dropoff_stop_id
            ? Number(leg.dropoff_stop_id)
            : null,
          fare: Number(leg.fare) || 0,
          bus_id: Number(leg.bus_id),
          route_id: Number(leg.route_id),
          seats: Array.isArray(leg.seats) ? leg.seats : [],
        })),
      };
    });

    return res.json(bookings);
  } catch (error) {
    console.error("Admin bookings error:", error);
    return res.status(500).json({
      message: "Failed to fetch bookings.",
    });
  }
});

/* =========================
   ADMIN USERS
========================= */

router.get("/users", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.username,
        u.email,
        u.mobile,
        u.role,
        u.account_status,
        COUNT(
          CASE
            WHEN bk.booking_status = 'confirmed'
            THEN bk.booking_id
          END
        ) AS booking_count,
        COALESCE(
          SUM(
            CASE
              WHEN bk.booking_status = 'confirmed'
              THEN bk.total_fare
              ELSE 0
            END
          ),
          0
        ) AS total_spent
      FROM users u
      LEFT JOIN bookings bk ON u.user_id = bk.user_id
      GROUP BY
        u.user_id,
        u.first_name,
        u.last_name,
        u.username,
        u.email,
        u.mobile,
        u.role,
        u.account_status
      ORDER BY u.user_id DESC
    `);

    const users = result.rows.map((user) => ({
      user_id: Number(user.user_id),
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      account_status: user.account_status,
      booking_count: Number(user.booking_count) || 0,
      total_spent: Number(user.total_spent) || 0,
    }));

    return res.json(users);
  } catch (error) {
    console.error("Admin users error:", error);
    return res.status(500).json({
      message: "Failed to fetch users.",
    });
  }
});

router.put("/users/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const firstName = String(req.body.first_name || "").trim();
    const lastName = String(req.body.last_name || "").trim();
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const mobile = String(req.body.mobile || "").trim();

    if (!firstName || !lastName || !username || !email || !mobile) {
      return res.status(400).json({
        message: "All user fields are required.",
      });
    }

    if (!/^[a-zA-Z\s]+$/.test(firstName)) {
      return res.status(400).json({
        message: "First name can only contain letters and spaces.",
      });
    }

    if (!/^[a-zA-Z\s]+$/.test(lastName)) {
      return res.status(400).json({
        message: "Last name can only contain letters and spaces.",
      });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username) || username.length < 3) {
      return res.status(400).json({
        message: "Enter a valid username with at least 3 characters.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({
        message: "Enter a valid email address.",
      });
    }

    if (!/^(98|97|96)[0-9]{8}$/.test(mobile)) {
      return res.status(400).json({
        message: "Enter a valid 10-digit Nepal mobile number.",
      });
    }

    const existingUser = await pool.query(
      `
      SELECT user_id, role
      FROM users
      WHERE user_id = $1
      `,
      [userId],
    );

    if (existingUser.rows.length === 0) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (existingUser.rows[0].role !== "passenger") {
      return res.status(403).json({
        message:
          "Only passenger accounts can be edited here. Use driver management for drivers.",
      });
    }

    const duplicateResult = await pool.query(
      `
      SELECT user_id
      FROM users
      WHERE user_id <> $1
        AND (
          LOWER(username) = LOWER($2)
          OR mobile = $3
          OR LOWER(email) = LOWER($4)
        )
      LIMIT 1
      `,
      [userId, username, mobile, email],
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        message: "Username, mobile number, or email is already registered.",
      });
    }

    const result = await pool.query(
      `
      UPDATE users
      SET
        first_name = $1,
        last_name = $2,
        username = $3,
        email = $4,
        mobile = $5
      WHERE user_id = $6
        AND role = 'passenger'
      RETURNING
        user_id,
        first_name,
        last_name,
        username,
        email,
        mobile,
        role,
        account_status
      `,
      [firstName, lastName, username, email, mobile, userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Passenger account not found.",
      });
    }

    return res.json({
      message: "User updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update user error:", error);
    return res.status(500).json({
      message: "Failed to update user.",
    });
  }
});

router.patch("/users/:userId/status", async (req, res) => {
  try {
    const { userId } = req.params;
    const { account_status } = req.body;

    if (!["active", "inactive"].includes(account_status)) {
      return res.status(400).json({
        message: "Account status must be active or inactive.",
      });
    }

    const result = await pool.query(
      `
      UPDATE users
      SET account_status = $1
      WHERE user_id = $2
        AND role = 'passenger'
      RETURNING
        user_id,
        username,
        role,
        account_status
      `,
      [account_status, userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Passenger account not found.",
      });
    }

    return res.json({
      message: `Passenger account ${
        account_status === "active" ? "activated" : "deactivated"
      } successfully.`,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update user status error:", error);
    return res.status(500).json({
      message: "Failed to update account status.",
    });
  }
});

/* =========================
   ADMIN BUSES
========================= */

router.get("/buses", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        bus_id,
        bus_number,
        operator_name,
        bus_type,
        total_seats,
        facilities
      FROM buses
      ORDER BY bus_id DESC
    `);

    return res.json(result.rows);
  } catch (error) {
    console.error("Admin buses error:", error);
    return res.status(500).json({
      message: "Failed to fetch buses.",
    });
  }
});

router.post("/buses", async (req, res) => {
  try {
    const { bus_number, operator_name, bus_type, total_seats, facilities } =
      req.body;

    if (!bus_number || !operator_name || !bus_type || !total_seats) {
      return res.status(400).json({
        message: "All required fields must be provided.",
      });
    }

    const cleanBusNumber = bus_number.trim();

    if (!cleanBusNumber) {
      return res.status(400).json({
        message: "Bus registration number cannot be empty.",
      });
    }

    const existingBus = await pool.query(
      `
      SELECT bus_id
      FROM buses
      WHERE LOWER(TRIM(bus_number)) = LOWER(TRIM($1))
      LIMIT 1
      `,
      [cleanBusNumber],
    );

    if (existingBus.rows.length > 0) {
      return res.status(409).json({
        message: "A bus with this registration number already exists.",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO buses (
        bus_number,
        operator_name,
        bus_type,
        total_seats,
        facilities
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        bus_id,
        bus_number,
        operator_name,
        bus_type,
        total_seats,
        facilities
      `,
      [
        cleanBusNumber,
        operator_name.trim(),
        bus_type.trim(),
        Number(total_seats),
        facilities?.trim() || "",
      ],
    );

    return res.status(201).json({
      message: "Bus added successfully.",
      bus: result.rows[0],
    });
  } catch (error) {
    console.error("Add bus error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A bus with this registration number already exists.",
      });
    }

    return res.status(500).json({
      message: "Failed to add bus.",
    });
  }
});

router.put("/buses/:busId", async (req, res) => {
  try {
    const { busId } = req.params;
    const { bus_number, operator_name, bus_type, total_seats, facilities } =
      req.body;

    if (!bus_number || !operator_name || !bus_type || !total_seats) {
      return res.status(400).json({
        message: "All required fields must be provided.",
      });
    }

    const cleanBusNumber = bus_number.trim();

    if (!cleanBusNumber) {
      return res.status(400).json({
        message: "Bus registration number cannot be empty.",
      });
    }

    const existingBus = await pool.query(
      `
      SELECT bus_id
      FROM buses
      WHERE LOWER(TRIM(bus_number)) = LOWER(TRIM($1))
        AND bus_id <> $2
      LIMIT 1
      `,
      [cleanBusNumber, busId],
    );

    if (existingBus.rows.length > 0) {
      return res.status(409).json({
        message: "A bus with this registration number already exists.",
      });
    }

    const result = await pool.query(
      `
      UPDATE buses
      SET
        bus_number = $1,
        operator_name = $2,
        bus_type = $3,
        total_seats = $4,
        facilities = $5
      WHERE bus_id = $6
      RETURNING
        bus_id,
        bus_number,
        operator_name,
        bus_type,
        total_seats,
        facilities
      `,
      [
        cleanBusNumber,
        operator_name.trim(),
        bus_type.trim(),
        Number(total_seats),
        facilities?.trim() || "",
        busId,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Bus not found.",
      });
    }

    return res.json({
      message: "Bus updated successfully.",
      bus: result.rows[0],
    });
  } catch (error) {
    console.error("Update bus error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A bus with this registration number already exists.",
      });
    }

    return res.status(500).json({
      message: "Failed to update bus.",
    });
  }
});

router.delete("/buses/:busId", async (req, res) => {
  try {
    const { busId } = req.params;

    const result = await pool.query(
      `
      DELETE FROM buses
      WHERE bus_id = $1
      RETURNING bus_id
      `,
      [busId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Bus not found.",
      });
    }

    return res.json({
      message: "Bus deleted successfully.",
    });
  } catch (error) {
    console.error("Delete bus error:", error);
    return res.status(500).json({
      message:
        "Unable to delete this bus. It may be linked to existing schedules.",
    });
  }
});

/* =========================
   ADMIN ROUTES
========================= */

router.get("/routes", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        route_id,
        origin,
        destination
      FROM routes
      ORDER BY route_id DESC
    `);

    return res.json(result.rows);
  } catch (error) {
    console.error("Admin routes error:", error);
    return res.status(500).json({
      message: "Failed to fetch routes.",
    });
  }
});

router.post("/routes", async (req, res) => {
  try {
    const { origin, destination } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({
        message: "Origin and destination are required.",
      });
    }

    const cleanOrigin = origin.trim();
    const cleanDestination = destination.trim();

    if (!cleanOrigin || !cleanDestination) {
      return res.status(400).json({
        message: "Origin and destination cannot be empty.",
      });
    }

    if (cleanOrigin.toLowerCase() === cleanDestination.toLowerCase()) {
      return res.status(400).json({
        message: "Origin and destination cannot be the same.",
      });
    }

    const duplicateResult = await pool.query(
      `
      SELECT route_id
      FROM routes
      WHERE LOWER(origin) = LOWER($1)
        AND LOWER(destination) = LOWER($2)
      `,
      [cleanOrigin, cleanDestination],
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        message: "This route already exists.",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO routes (origin, destination)
      VALUES ($1, $2)
      RETURNING route_id, origin, destination
      `,
      [cleanOrigin, cleanDestination],
    );

    return res.status(201).json({
      message: "Route added successfully.",
      route: result.rows[0],
    });
  } catch (error) {
    console.error("Add route error:", error);
    return res.status(500).json({
      message: "Failed to add route.",
    });
  }
});

router.put("/routes/:routeId", async (req, res) => {
  try {
    const { routeId } = req.params;
    const { origin, destination } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({
        message: "Origin and destination are required.",
      });
    }

    const cleanOrigin = origin.trim();
    const cleanDestination = destination.trim();

    if (!cleanOrigin || !cleanDestination) {
      return res.status(400).json({
        message: "Origin and destination cannot be empty.",
      });
    }

    if (cleanOrigin.toLowerCase() === cleanDestination.toLowerCase()) {
      return res.status(400).json({
        message: "Origin and destination cannot be the same.",
      });
    }

    const existingRoute = await pool.query(
      `
      SELECT route_id
      FROM routes
      WHERE route_id = $1
      `,
      [routeId],
    );

    if (existingRoute.rows.length === 0) {
      return res.status(404).json({
        message: "Route not found.",
      });
    }

    const duplicateResult = await pool.query(
      `
      SELECT route_id
      FROM routes
      WHERE LOWER(origin) = LOWER($1)
        AND LOWER(destination) = LOWER($2)
        AND route_id <> $3
      `,
      [cleanOrigin, cleanDestination, routeId],
    );

    if (duplicateResult.rows.length > 0) {
      return res.status(409).json({
        message: "Another route with these locations already exists.",
      });
    }

    const result = await pool.query(
      `
      UPDATE routes
      SET
        origin = $1,
        destination = $2
      WHERE route_id = $3
      RETURNING route_id, origin, destination
      `,
      [cleanOrigin, cleanDestination, routeId],
    );

    return res.json({
      message: "Route updated successfully.",
      route: result.rows[0],
    });
  } catch (error) {
    console.error("Update route error:", error);
    return res.status(500).json({
      message: "Failed to update route.",
    });
  }
});

router.delete("/routes/:routeId", async (req, res) => {
  try {
    const { routeId } = req.params;

    const scheduleResult = await pool.query(
      `
      SELECT schedule_id
      FROM schedules
      WHERE route_id = $1
      LIMIT 1
      `,
      [routeId],
    );

    if (scheduleResult.rows.length > 0) {
      return res.status(409).json({
        message:
          "This route cannot be deleted because it is linked to a schedule.",
      });
    }

    const result = await pool.query(
      `
      DELETE FROM routes
      WHERE route_id = $1
      RETURNING route_id
      `,
      [routeId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Route not found.",
      });
    }

    return res.json({
      message: "Route deleted successfully.",
    });
  } catch (error) {
    console.error("Delete route error:", error);
    return res.status(500).json({
      message: "Failed to delete route.",
    });
  }
});

/* =========================
   REPORT OVERVIEW
========================= */

router.get("/reports/overview", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const result = await pool.query(
      `
      WITH date_range AS (
        SELECT
          COALESCE($1::date, CURRENT_DATE - INTERVAL '29 days') AS start_date,
          COALESCE($2::date, CURRENT_DATE) AS end_date
      ),
      filtered_bookings AS (
        SELECT
          bk.booking_id,
          bk.user_id,
          bk.total_fare,
          bk.booking_status,
          bk.payment_status
        FROM bookings bk
        CROSS JOIN date_range dr
        WHERE bk.booking_date::date BETWEEN dr.start_date AND dr.end_date
      ),
      confirmed_bookings AS (
        SELECT *
        FROM filtered_bookings
        WHERE booking_status = 'confirmed'
      ),
      confirmed_seats AS (
        SELECT COUNT(bs.booking_seat_id) AS tickets_sold
        FROM booking_seats bs
        INNER JOIN booking_legs bl
          ON bs.booking_leg_id = bl.booking_leg_id
        INNER JOIN bookings bk
          ON bl.booking_id = bk.booking_id
        CROSS JOIN date_range dr
        WHERE bk.booking_status = 'confirmed'
          AND bk.booking_date::date BETWEEN dr.start_date AND dr.end_date
      )
      SELECT
        (SELECT COUNT(*) FROM filtered_bookings) AS total_bookings,
        (SELECT COUNT(*) FROM confirmed_bookings) AS confirmed_bookings,
        (
          SELECT COUNT(*)
          FROM filtered_bookings
          WHERE booking_status = 'cancelled'
        ) AS cancelled_bookings,
        (
          SELECT COUNT(*)
          FROM filtered_bookings
          WHERE booking_status = 'pending'
        ) AS pending_bookings,
        (
          SELECT COALESCE(SUM(total_fare), 0)
          FROM confirmed_bookings
        ) AS total_revenue,
        (
          SELECT COALESCE(AVG(total_fare), 0)
          FROM confirmed_bookings
        ) AS average_booking_value,
        (SELECT tickets_sold FROM confirmed_seats) AS tickets_sold,
        (
          SELECT COUNT(DISTINCT user_id)
          FROM filtered_bookings
        ) AS customers
      `,
      [startDate || null, endDate || null],
    );

    const row = result.rows[0];

    return res.json({
      start_date: startDate || null,
      end_date: endDate || null,
      total_bookings: Number(row.total_bookings) || 0,
      confirmed_bookings: Number(row.confirmed_bookings) || 0,
      cancelled_bookings: Number(row.cancelled_bookings) || 0,
      pending_bookings: Number(row.pending_bookings) || 0,
      total_revenue: Number(row.total_revenue) || 0,
      average_booking_value: Number(row.average_booking_value) || 0,
      tickets_sold: Number(row.tickets_sold) || 0,
      customers: Number(row.customers) || 0,
    });
  } catch (error) {
    console.error("Admin reports overview error:", error);
    return res.status(500).json({
      message: "Failed to fetch report overview.",
    });
  }
});

/* =========================
   REVENUE REPORT
========================= */

router.get("/reports/revenue", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const result = await pool.query(
      `
      WITH date_range AS (
        SELECT
          COALESCE($1::date, CURRENT_DATE - INTERVAL '29 days') AS start_date,
          COALESCE($2::date, CURRENT_DATE) AS end_date
      ),
      calendar AS (
        SELECT generate_series(
          (SELECT start_date FROM date_range),
          (SELECT end_date FROM date_range),
          INTERVAL '1 day'
        )::date AS report_date
      )
      SELECT
        c.report_date,
        COUNT(
          CASE
            WHEN bk.booking_status = 'confirmed'
            THEN bk.booking_id
          END
        ) AS bookings,
        COALESCE(
          SUM(
            CASE
              WHEN bk.booking_status = 'confirmed'
              THEN bk.total_fare
              ELSE 0
            END
          ),
          0
        ) AS revenue
      FROM calendar c
      LEFT JOIN bookings bk
        ON bk.booking_date::date = c.report_date
      GROUP BY c.report_date
      ORDER BY c.report_date ASC
      `,
      [startDate || null, endDate || null],
    );

    const revenue = result.rows.map((row) => ({
      date: row.report_date,
      bookings: Number(row.bookings) || 0,
      revenue: Number(row.revenue) || 0,
    }));

    return res.json(revenue);
  } catch (error) {
    console.error("Admin revenue report error:", error);
    return res.status(500).json({
      message: "Failed to fetch revenue report.",
    });
  }
});

/* =========================
   ROUTE PERFORMANCE
========================= */

router.get("/reports/routes", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const result = await pool.query(
      `
      WITH date_range AS (
        SELECT
          COALESCE($1::date, CURRENT_DATE - INTERVAL '29 days') AS start_date,
          COALESCE($2::date, CURRENT_DATE) AS end_date
      )
      SELECT
        r.route_id,
        r.origin,
        r.destination,
        COUNT(
          DISTINCT CASE
            WHEN bk.booking_status = 'confirmed'
            THEN bk.booking_id
          END
        ) AS bookings,
        COUNT(bs.booking_seat_id) AS tickets_sold,
        COALESCE(
          SUM(
            CASE
              WHEN bk.booking_status = 'confirmed'
              THEN bl.fare
              ELSE 0
            END
          ),
          0
        ) AS revenue
      FROM routes r
      INNER JOIN schedules s ON s.route_id = r.route_id
      INNER JOIN booking_legs bl ON bl.schedule_id = s.schedule_id
      INNER JOIN bookings bk ON bl.booking_id = bk.booking_id
      LEFT JOIN booking_seats bs ON bs.booking_leg_id = bl.booking_leg_id
      CROSS JOIN date_range dr
      WHERE bl.travel_date BETWEEN dr.start_date AND dr.end_date
      GROUP BY r.route_id, r.origin, r.destination
      ORDER BY revenue DESC, tickets_sold DESC
      `,
      [startDate || null, endDate || null],
    );

    const routes = result.rows.map((row) => ({
      route_id: Number(row.route_id),
      origin: row.origin,
      destination: row.destination,
      bookings: Number(row.bookings) || 0,
      tickets_sold: Number(row.tickets_sold) || 0,
      revenue: Number(row.revenue) || 0,
    }));

    return res.json(routes);
  } catch (error) {
    console.error("Admin route report error:", error);
    return res.status(500).json({
      message: "Failed to fetch route report.",
    });
  }
});

/* =========================
   BUS PERFORMANCE
========================= */

router.get("/reports/buses", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const result = await pool.query(
      `
      WITH date_range AS (
        SELECT
          COALESCE($1::date, CURRENT_DATE - INTERVAL '29 days') AS start_date,
          COALESCE($2::date, CURRENT_DATE) AS end_date
      ),
      trip_data AS (
        SELECT
          s.schedule_id,
          s.bus_id,
          COUNT(DISTINCT bl.booking_leg_id) AS booked_legs,
          COUNT(bs.booking_seat_id) AS seats_sold,
          COALESCE(
            SUM(
              CASE
                WHEN bk.booking_status = 'confirmed'
                THEN bl.fare
                ELSE 0
              END
            ),
            0
          ) AS revenue
        FROM schedules s
        LEFT JOIN booking_legs bl ON bl.schedule_id = s.schedule_id
        LEFT JOIN bookings bk ON bl.booking_id = bk.booking_id
        LEFT JOIN booking_seats bs ON bs.booking_leg_id = bl.booking_leg_id
        CROSS JOIN date_range dr
        WHERE
          (
            bl.travel_date IS NULL
            OR bl.travel_date BETWEEN dr.start_date AND dr.end_date
          )
        GROUP BY s.schedule_id, s.bus_id
      )
      SELECT
        b.bus_id,
        b.bus_number,
        b.operator_name,
        b.bus_type,
        b.total_seats,
        COUNT(DISTINCT td.schedule_id) AS trips,
        COALESCE(SUM(td.booked_legs), 0) AS booked_legs,
        COALESCE(SUM(td.seats_sold), 0) AS tickets_sold,
        COALESCE(SUM(td.revenue), 0) AS revenue,
        CASE
          WHEN (COUNT(DISTINCT td.schedule_id) * b.total_seats) > 0
          THEN ROUND(
            (
              SUM(td.seats_sold)::numeric /
              (COUNT(DISTINCT td.schedule_id) * b.total_seats)
            ) * 100,
            2
          )
          ELSE 0
        END AS occupancy_rate
      FROM buses b
      LEFT JOIN trip_data td ON td.bus_id = b.bus_id
      GROUP BY
        b.bus_id,
        b.bus_number,
        b.operator_name,
        b.bus_type,
        b.total_seats
      ORDER BY revenue DESC, tickets_sold DESC
      `,
      [startDate || null, endDate || null],
    );

    const buses = result.rows.map((row) => ({
      bus_id: Number(row.bus_id),
      bus_number: row.bus_number,
      operator_name: row.operator_name,
      bus_type: row.bus_type,
      total_seats: Number(row.total_seats) || 0,
      trips: Number(row.trips) || 0,
      booked_legs: Number(row.booked_legs) || 0,
      tickets_sold: Number(row.tickets_sold) || 0,
      revenue: Number(row.revenue) || 0,
      occupancy_rate: Number(row.occupancy_rate) || 0,
    }));

    return res.json(buses);
  } catch (error) {
    console.error("Admin bus report error:", error);
    return res.status(500).json({
      message: "Failed to fetch bus report.",
    });
  }
});

/* =========================
   404
========================= */

router.use((req, res) => {
  return res.status(404).json({
    message: "Admin API route not found.",
  });
});

module.exports = router;
