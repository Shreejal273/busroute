import React, { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaChevronRight,
  FaClock,
  FaIdCard,
  FaRoute,
  FaSignOutAlt,
  FaTachometerAlt,
} from "react-icons/fa";

import styles from "./DriverTrips.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000/api";
const APP_TIMEZONE = "Asia/Kathmandu";

function getDateOnly(value) {
  if (!value) {
    return "";
  }

  const raw = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) {
    const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : "";
  }

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
}

function formatDate(value) {
  const dateOnly = getDateOnly(value);

  if (!dateOnly) {
    return "Date unavailable";
  }

  const date = new Date(`${dateOnly}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateOnly;
  }

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) {
    return "Time unavailable";
  }

  const [hours, minutes] = String(value).split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return String(value);
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function getInitials(user) {
  const first = user?.first_name?.charAt(0) || "";
  const last = user?.last_name?.charAt(0) || "";

  return `${first}${last}`.toUpperCase() || "DR";
}

export default function DriverTrips() {
  const navigate = useNavigate();
  const { user, token, isLoggedIn, logout } = useAuth();

  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "driver") {
      return;
    }

    const fetchSchedules = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/driver/schedules`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load assigned trips.");
        }

        setSchedules(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Driver trips error:", err);
        setError(err.message || "Unable to load assigned trips.");
      } finally {
        setLoading(false);
      }
    };

    fetchSchedules();
  }, [isLoggedIn, token, user?.role]);

  const todayDate = getDateOnly(new Date());

  const sortedSchedules = useMemo(() => {
    return [...schedules].sort((a, b) => {
      const firstDate = getDateOnly(a.travel_date);
      const secondDate = getDateOnly(b.travel_date);

      if (firstDate !== secondDate) {
        return firstDate.localeCompare(secondDate);
      }

      return String(a.departure_time || "").localeCompare(
        String(b.departure_time || ""),
      );
    });
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    return sortedSchedules.filter((schedule) => {
      const scheduleDate = getDateOnly(schedule.travel_date);

      if (filter === "today") {
        return scheduleDate === todayDate;
      }

      if (filter === "upcoming") {
        return scheduleDate >= todayDate;
      }

      if (filter === "completed") {
        return scheduleDate < todayDate;
      }

      return true;
    });
  }, [sortedSchedules, filter, todayDate]);

  const counts = useMemo(() => {
    return {
      all: schedules.length,
      today: schedules.filter(
        (schedule) => getDateOnly(schedule.travel_date) === todayDate,
      ).length,
      upcoming: schedules.filter(
        (schedule) => getDateOnly(schedule.travel_date) >= todayDate,
      ).length,
      completed: schedules.filter(
        (schedule) => getDateOnly(schedule.travel_date) < todayDate,
      ).length,
    };
  }, [schedules, todayDate]);

  const handleLogout = () => {
    logout();

    navigate("/login", {
      replace: true,
    });
  };

  const handleTripDetails = (scheduleId) => {
    navigate(`/driver/trips/${scheduleId}`);
  };

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "driver") {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <h2>BusRoute</h2>
          <span>DRIVER</span>
        </div>

        <nav className={styles.navigation}>
          <div className={styles.sectionTitle}>MAIN</div>

          <button
            type="button"
            className={styles.navLink}
            onClick={() => navigate("/driver")}
          >
            <FaTachometerAlt />
            <span>Dashboard</span>
          </button>

          <div className={styles.sectionTitle}>OPERATIONS</div>

          <button
            type="button"
            className={`${styles.navLink} ${styles.active}`}
          >
            <FaRoute />
            <span>My Trips</span>
          </button>

          <div className={styles.sectionTitle}>DRIVER</div>

          <button
            type="button"
            className={styles.navLink}
            onClick={() => navigate("/driver#profile")}
          >
            <FaIdCard />
            <span>My Profile</span>
          </button>
        </nav>

        <button
          type="button"
          className={styles.logoutButton}
          onClick={handleLogout}
        >
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </aside>

      <div className={styles.main}>
        <header className={styles.header}>
          <div>
            <span className={styles.headerLabel}>BUSROUTE DRIVER</span>
            <h1>My Trips</h1>
          </div>

          <div className={styles.driverUser}>
            <div className={styles.driverAvatar}>{getInitials(user)}</div>

            <div className={styles.driverUserText}>
              <strong>
                {user?.first_name || "Driver"} {user?.last_name || ""}
              </strong>
              <span>Driver</span>
            </div>
          </div>
        </header>

        <main className={styles.content}>
          <section className={styles.pageIntro}>
            <div>
              <span className={styles.pageEyebrow}>TRIP MANAGEMENT</span>
              <h2>My Trips</h2>
              <p>View and manage all schedules assigned to you.</p>
            </div>

            <div className={styles.totalBadge}>
              <FaRoute />
              {schedules.length} {schedules.length === 1 ? "Trip" : "Trips"}
            </div>
          </section>

          {error && <div className={styles.errorMessage}>{error}</div>}

          <section className={styles.filterCard}>
            <button
              type="button"
              className={`${styles.filterButton} ${
                filter === "all" ? styles.filterActive : ""
              }`}
              onClick={() => setFilter("all")}
            >
              <span>All Trips</span>
              <strong>{counts.all}</strong>
            </button>

            <button
              type="button"
              className={`${styles.filterButton} ${
                filter === "today" ? styles.filterActive : ""
              }`}
              onClick={() => setFilter("today")}
            >
              <span>Today</span>
              <strong>{counts.today}</strong>
            </button>

            <button
              type="button"
              className={`${styles.filterButton} ${
                filter === "upcoming" ? styles.filterActive : ""
              }`}
              onClick={() => setFilter("upcoming")}
            >
              <span>Upcoming</span>
              <strong>{counts.upcoming}</strong>
            </button>

            <button
              type="button"
              className={`${styles.filterButton} ${
                filter === "completed" ? styles.filterActive : ""
              }`}
              onClick={() => setFilter("completed")}
            >
              <span>Completed</span>
              <strong>{counts.completed}</strong>
            </button>
          </section>

          {loading ? (
            <section className={styles.loadingCard}>
              <div className={styles.spinner} />
              <span>Loading your trips...</span>
            </section>
          ) : filteredSchedules.length === 0 ? (
            <section className={styles.emptyCard}>
              <div className={styles.emptyIcon}>
                <FaRoute />
              </div>

              <h3>
                {filter === "today"
                  ? "No trips today"
                  : filter === "upcoming"
                    ? "No upcoming trips"
                    : filter === "completed"
                      ? "No completed trips"
                      : "No assigned trips"}
              </h3>

              <p>
                {filter === "all"
                  ? "Trips assigned to you by an administrator will appear here."
                  : "There are no trips in this category right now."}
              </p>
            </section>
          ) : (
            <section className={styles.tripList}>
              {filteredSchedules.map((schedule) => {
                const scheduleDate = getDateOnly(schedule.travel_date);
                const isToday = scheduleDate === todayDate;
                const isCompleted = scheduleDate < todayDate;

                return (
                  <article
                    key={schedule.schedule_id}
                    className={styles.tripCard}
                  >
                    <div className={styles.tripMain}>
                      <div className={styles.tripDateBox}>
                        <span>{isToday ? "TODAY" : "TRIP"}</span>

                        <strong>
                          {new Date(
                            `${scheduleDate}T00:00:00`,
                          ).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </strong>

                        <small>
                          {new Date(
                            `${scheduleDate}T00:00:00`,
                          ).toLocaleDateString("en-US", {
                            weekday: "short",
                          })}
                        </small>
                      </div>

                      <div className={styles.tripRoute}>
                        <div className={styles.routePoint}>
                          <span>DEPARTURE</span>
                          <strong>{schedule.origin}</strong>
                          <small>{formatTime(schedule.departure_time)}</small>
                        </div>

                        <div className={styles.routeArrow}>
                          <span />
                          <FaArrowRight />
                          <span />
                        </div>

                        <div className={styles.routePoint}>
                          <span>ARRIVAL</span>
                          <strong>{schedule.destination}</strong>
                          <small>{formatTime(schedule.arrival_time)}</small>
                        </div>
                      </div>

                      <div className={styles.tripBus}>
                        <div className={styles.busIcon}>
                          <FaBus />
                        </div>

                        <div>
                          <strong>{schedule.bus_number}</strong>
                          <span>{schedule.bus_type || "Bus"}</span>
                        </div>
                      </div>

                      <div className={styles.tripStatus}>
                        <span
                          className={
                            isCompleted
                              ? styles.completedStatus
                              : isToday
                                ? styles.todayStatus
                                : styles.upcomingStatus
                          }
                        >
                          {isCompleted
                            ? "Completed"
                            : isToday
                              ? "Today"
                              : "Upcoming"}
                        </span>
                      </div>

                      <button
                        type="button"
                        className={styles.detailsButton}
                        onClick={() => handleTripDetails(schedule.schedule_id)}
                      >
                        <span>Details</span>
                        <FaChevronRight />
                      </button>
                    </div>

                    <div className={styles.tripMeta}>
                      <div>
                        <FaCalendarAlt />
                        <span>{formatDate(schedule.travel_date)}</span>
                      </div>

                      <div>
                        <FaClock />
                        <span>
                          {formatTime(schedule.departure_time)} -{" "}
                          {formatTime(schedule.arrival_time)}
                        </span>
                      </div>

                      <div>
                        <FaRoute />
                        <span>Schedule #{schedule.schedule_id}</span>
                      </div>

                      <div>
                        <FaBus />
                        <span>
                          {schedule.total_seats
                            ? `${schedule.total_seats} seats`
                            : "Bus assigned"}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
