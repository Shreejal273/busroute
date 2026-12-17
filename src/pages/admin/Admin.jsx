import React, { useEffect, useState } from "react";

import {
  FaBus,
  FaRoute,
  FaCalendarAlt,
  FaTicketAlt,
  FaUsers,
} from "react-icons/fa";

import Admincss from "./Admin.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Admin() {
  const { user } = useAuth();

  const [stats, setStats] = useState({
    total_buses: 0,
    active_routes: 0,
    upcoming_schedules: 0,
    total_bookings: 0,
    registered_users: 0,
  });

  const [recentBookings, setRecentBookings] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          setError("Authentication token not found.");
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/admin/dashboard",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load dashboard data.");
        }

        setStats(data.stats || {});
        setRecentBookings(data.recentBookings || []);
        setUpcomingSchedules(data.upcomingSchedules || []);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <div className={Admincss.page}>
      <div className={Admincss.pageHeader}>
        <div>
          <h2>Dashboard</h2>

          <p>
            Welcome back, {user?.first_name || "Admin"}. Here's what's happening
            with your BusRoute system.
          </p>
        </div>
      </div>

      {error && <div className={Admincss.errorMessage}>{error}</div>}

      <section className={Admincss.statsGrid}>
        <div className={Admincss.statCard}>
          <div className={Admincss.statIcon}>
            <FaBus />
          </div>

          <div>
            <span>Total Buses</span>

            <strong>{loading ? "..." : stats.total_buses}</strong>
          </div>
        </div>

        <div className={Admincss.statCard}>
          <div className={Admincss.statIcon}>
            <FaRoute />
          </div>

          <div>
            <span>Active Routes</span>

            <strong>{loading ? "..." : stats.active_routes}</strong>
          </div>
        </div>

        <div className={Admincss.statCard}>
          <div className={Admincss.statIcon}>
            <FaCalendarAlt />
          </div>

          <div>
            <span>Upcoming Schedules</span>

            <strong>{loading ? "..." : stats.upcoming_schedules}</strong>
          </div>
        </div>

        <div className={Admincss.statCard}>
          <div className={Admincss.statIcon}>
            <FaTicketAlt />
          </div>

          <div>
            <span>Total Bookings</span>

            <strong>{loading ? "..." : stats.total_bookings}</strong>
          </div>
        </div>

        <div className={Admincss.statCard}>
          <div className={Admincss.statIcon}>
            <FaUsers />
          </div>

          <div>
            <span>Registered Users</span>

            <strong>{loading ? "..." : stats.registered_users}</strong>
          </div>
        </div>
      </section>

      <section className={Admincss.dashboardGrid}>
        <div className={Admincss.dashboardCard}>
          <div className={Admincss.cardHeader}>
            <div>
              <h3>Recent Bookings</h3>

              <p>Latest bookings made by passengers.</p>
            </div>
          </div>

          {loading ? (
            <div className={Admincss.emptyState}>Loading bookings...</div>
          ) : recentBookings.length === 0 ? (
            <div className={Admincss.emptyState}>
              No recent bookings to display.
            </div>
          ) : (
            <div className={Admincss.bookingList}>
              {recentBookings.map((booking) => (
                <div key={booking.booking_id} className={Admincss.bookingItem}>
                  <div>
                    <strong>
                      {booking.first_name} {booking.last_name}
                    </strong>

                    <span>
                      {booking.origin} → {booking.destination}
                    </span>

                    <small>Bus: {booking.bus_number}</small>
                  </div>

                  <div className={Admincss.bookingRight}>
                    <strong>
                      NPR {Number(booking.total_fare || 0).toLocaleString()}
                    </strong>

                    <span>{booking.booking_status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={Admincss.dashboardCard}>
          <div className={Admincss.cardHeader}>
            <div>
              <h3>Upcoming Schedules</h3>

              <p>Upcoming trips in the system.</p>
            </div>
          </div>

          {loading ? (
            <div className={Admincss.emptyState}>Loading schedules...</div>
          ) : upcomingSchedules.length === 0 ? (
            <div className={Admincss.emptyState}>
              No upcoming schedules to display.
            </div>
          ) : (
            <div className={Admincss.scheduleList}>
              {upcomingSchedules.map((schedule) => (
                <div
                  key={schedule.schedule_id}
                  className={Admincss.scheduleItem}
                >
                  <div>
                    <strong>
                      {schedule.origin} → {schedule.destination}
                    </strong>

                    <span>Bus: {schedule.bus_number}</span>
                  </div>

                  <div className={Admincss.scheduleRight}>
                    <strong>{schedule.departure_time}</strong>

                    <span>
                      NPR {Number(schedule.fare || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
