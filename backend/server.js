const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const bookingRoutes = require("./routes/booking");

const adminRoutes = require("./routes/admin");
const adminDriverRoutes = require("./routes/adminDrivers");
const adminDriverAssignmentRoutes = require("./routes/adminDriverAssignments");
const adminTrackingRoutes = require("./routes/adminTracking");

const driverScheduleRoutes = require("./routes/driverSchedules");
const driverTripDetailsRoutes = require("./routes/driverTripDetails");
const driverTripOperationsRoutes = require("./routes/driverTripOperations");
const driverTrackingRoutes = require("./routes/driverTracking");

const schedulesRoutes = require("./routes/schedules");
const busesRoutes = require("./routes/buses");
const scheduleStopRoutes = require("./routes/scheduleStops");
const stopLocationRoutes = require("./routes/stopLocations");

const notificationsRoutes = require("./routes/notifications");
const userNotificationRoutes = require("./routes/userNotifications");
const passengerTrackingRoutes = require("./routes/passengerTracking");
const routeCitiesRoutes = require("./routes/routeCities");

const app = express();

const PORT = 5000;

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API health check
app.get("/", (req, res) => {
  res.json({
    message: "BusRoute API is running",
  });
});

// Authentication
app.use("/api/auth", authRoutes);

// Bus search
app.use("/api/buses", busesRoutes);

// Bookings
app.use("/api/bookings", bookingRoutes);

// Passenger tracking
app.use("/api/passenger", passengerTrackingRoutes);

// Schedules
app.use("/api/admin/schedules", schedulesRoutes);

// Notifications
app.use("/api/notifications", userNotificationRoutes);
app.use("/api/admin/notifications", notificationsRoutes);

// Schedule stops and stop locations
app.use("/api/schedule-stops", scheduleStopRoutes);
app.use("/api/stop-locations", stopLocationRoutes);

// Admin-specific routes
app.use("/api/admin/drivers", adminDriverRoutes);
app.use("/api/admin/driver-assignments", adminDriverAssignmentRoutes);

// Admin tracking MUST be before the general admin router.
app.use("/api/admin/tracking", adminTrackingRoutes);

// General admin routes
app.use("/api/admin", adminRoutes);

// Driver routes
app.use("/api/driver", driverScheduleRoutes);
app.use("/api/driver", driverTripDetailsRoutes);
app.use("/api/driver", driverTripOperationsRoutes);
app.use("/api/driver", driverTrackingRoutes);

// Route cities
app.use("/api/route-cities", routeCitiesRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    message: "API route not found",
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    message: "Internal server error",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`BusRoute backend running on http://localhost:${PORT}`);
});
