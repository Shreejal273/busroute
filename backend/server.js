require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const bookingRoutes = require("./routes/booking");
const paymentRoutes = require("./routes/payments");

const adminRoutes = require("./routes/admin");
const adminDriverRoutes = require("./routes/adminDrivers");
const adminDriverAssignmentRoutes = require("./routes/adminDriverAssignments");

const driverScheduleRoutes = require("./routes/driverSchedules");
const driverTripDetailsRoutes = require("./routes/driverTripDetails");
const driverTripOperationsRoutes = require("./routes/driverTripOperations");

const schedulesRoutes = require("./routes/schedules");
const busesRoutes = require("./routes/buses");
const scheduleStopRoutes = require("./routes/scheduleStops");
const stopLocationRoutes = require("./routes/stopLocations");

const notificationsRoutes = require("./routes/notifications");
const userNotificationRoutes = require("./routes/userNotifications");
const routeCitiesRoutes = require("./routes/routeCities");

const app = express();

const PORT = 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    message: "BusRoute API is running",
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/buses", busesRoutes);

app.use("/api/bookings", bookingRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/admin/schedules", schedulesRoutes);

app.use("/api/notifications", userNotificationRoutes);
app.use("/api/admin/notifications", notificationsRoutes);

app.use("/api/schedule-stops", scheduleStopRoutes);
app.use("/api/stop-locations", stopLocationRoutes);

app.use("/api/admin/drivers", adminDriverRoutes);
app.use("/api/admin/driver-assignments", adminDriverAssignmentRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/driver", driverScheduleRoutes);
app.use("/api/driver", driverTripDetailsRoutes);
app.use("/api/driver", driverTripOperationsRoutes);

app.use("/api/route-cities", routeCitiesRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: "API route not found",
  });
});

app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    message: "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`BusRoute backend running on http://localhost:${PORT}`);
});
