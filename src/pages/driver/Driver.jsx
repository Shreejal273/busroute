import React, { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaChevronDown,
  FaChevronRight,
  FaClock,
  FaIdCard,
  FaRoute,
  FaSignOutAlt,
  FaTachometerAlt,
  FaUserTie,
} from "react-icons/fa";

import styles from "./Driver.module.css";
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

  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);

  if (match) {
    return match[1];
  }

  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) {
    return "";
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

  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(year, month - 1, day);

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

function formatShortDate(value) {
  const dateOnly = getDateOnly(value);

  if (!dateOnly) {
    return {
      day: "—",
      weekday: "",
    };
  }

  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return {
    day: date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    weekday: date.toLocaleDateString("en-US", {
      weekday: "short",
    }),
  };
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

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: APP_TIMEZONE,
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
  );

  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";
}

export default function Driver() {
  const navigate = useNavigate();
  const profileMenuRef = useRef(null);

  const { user, token, isLoggedIn, logout } = useAuth();

  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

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
        console.error("Driver schedules error:", err);
        setError(err.message || "Unable to load assigned trips.");
      } finally {
        setLoading(false);
      }
    };

    fetchSchedules();
  }, [isLoggedIn, token, user?.role]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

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

  const upcomingSchedules = useMemo(() => {
    return sortedSchedules.filter((schedule) => {
      const scheduleDate = getDateOnly(schedule.travel_date);

      return scheduleDate && scheduleDate >= todayDate;
    });
  }, [sortedSchedules, todayDate]);

  const todaySchedules = schedules.filter(
    (schedule) => getDateOnly(schedule.travel_date) === todayDate,
  );

  const nextSchedule = upcomingSchedules[0] || null;

  const stats = {
    total: schedules.length,
    upcoming: upcomingSchedules.length,
    today: todaySchedules.length,
  };

  const handleLogout = () => {
    setProfileMenuOpen(false);

    logout();

    navigate("/login", {
      replace: true,
    });
  };

  const handleProfile = () => {
    setProfileMenuOpen(false);

    document.getElementById("profile")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleTrips = () => {
    setProfileMenuOpen(false);
    navigate("/driver/trips");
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
          <a href="/driver" className={`${styles.navLink} ${styles.active}`}>
            <FaTachometerAlt />
            <span>Dashboard</span>
          </a>

          <div className={styles.sectionTitle}>OPERATIONS</div>

          <a href="/driver/trips" className={styles.navLink}>
            <FaRoute />
            <span>My Trips</span>
          </a>

          <div className={styles.sectionTitle}>DRIVER</div>

          <a href="#profile" className={styles.navLink}>
            <FaIdCard />
            <span>My Profile</span>
          </a>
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
            <h1>Driver Portal</h1>
          </div>

          <div className={styles.profileWrapper} ref={profileMenuRef}>
            <button
              type="button"
              className={styles.profileButton}
              onClick={() => setProfileMenuOpen((current) => !current)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
            >
              <div className={styles.driverAvatar}>{getInitials(user)}</div>

              <div className={styles.driverUserText}>
                <strong>
                  {user?.first_name || "Driver"} {user?.last_name || ""}
                </strong>

                <span>Driver</span>
              </div>

              <FaChevronDown
                className={`${styles.profileChevron} ${
                  profileMenuOpen ? styles.profileChevronOpen : ""
                }`}
              />
            </button>

            {profileMenuOpen && (
              <div className={styles.profileDropdown} role="menu">
                <div className={styles.dropdownHeader}>
                  <div className={styles.dropdownAvatar}>
                    {getInitials(user)}
                  </div>

                  <div>
                    <strong>
                      {user?.first_name || "Driver"} {user?.last_name || ""}
                    </strong>

                    <span>@{user?.username || "driver"}</span>
                  </div>
                </div>

                <div className={styles.dropdownDivider} />

                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={handleProfile}
                >
                  <FaIdCard />
                  <span>My Profile</span>
                </button>

                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={handleTrips}
                >
                  <FaRoute />
                  <span>My Trips</span>
                </button>

                <div className={styles.dropdownDivider} />

                <button
                  type="button"
                  className={`${styles.dropdownItem} ${styles.dropdownLogout}`}
                  onClick={handleLogout}
                >
                  <FaSignOutAlt />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className={styles.content}>
          <section id="overview" className={styles.welcomeCard}>
            <div>
              <span className={styles.welcomeEyebrow}>DRIVER DASHBOARD</span>

              <h2>
                <span className={styles.greetingAccent}>{getGreeting()}</span>
                {", "}
                {user?.first_name || "Driver"}
              </h2>

              <p>Here is your assigned schedule and upcoming trips.</p>
            </div>

            <div className={styles.activeStatus}>
              <span />
              Active Driver
            </div>
          </section>

          {error && <div className={styles.errorMessage}>{error}</div>}

          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}>
                <FaRoute />
              </div>

              <div className={styles.statContent}>
                <span>Assigned Trips</span>
                <strong>{loading ? "—" : stats.total}</strong>
                <small>Total assignments</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.greenIcon}`}>
                <FaCalendarAlt />
              </div>

              <div className={styles.statContent}>
                <span>Upcoming</span>
                <strong>{loading ? "—" : stats.upcoming}</strong>
                <small>Future schedules</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                <FaClock />
              </div>

              <div className={styles.statContent}>
                <span>Today</span>
                <strong>{loading ? "—" : stats.today}</strong>
                <small>Today's trips</small>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div>
                <span>NEXT ASSIGNMENT</span>
                <h2>Next Trip</h2>
              </div>

              {nextSchedule && (
                <button
                  type="button"
                  className={styles.nextTripDetailsButton}
                  onClick={() => handleTripDetails(nextSchedule.schedule_id)}
                >
                  View Details
                  <FaChevronRight />
                </button>
              )}
            </div>

            {loading ? (
              <div className={styles.loadingCard}>
                <div className={styles.spinner} />
                Loading assigned schedule...
              </div>
            ) : nextSchedule ? (
              <div className={styles.nextTripCard}>
                <div className={styles.nextTripHeader}>
                  <div>
                    <span className={styles.tripLabel}>ASSIGNED TRIP</span>

                    <h3>
                      {nextSchedule.origin}
                      <FaArrowRight />
                      {nextSchedule.destination}
                    </h3>
                  </div>

                  <span className={styles.assignedBadge}>Assigned</span>
                </div>

                <div className={styles.routePanel}>
                  <div className={styles.routePoint}>
                    <span>DEPARTURE</span>

                    <strong>{nextSchedule.origin}</strong>

                    <small>{formatTime(nextSchedule.departure_time)}</small>
                  </div>

                  <div className={styles.routeMiddle}>
                    <div className={styles.routeLine} />

                    <div className={styles.routeBus}>
                      <FaBus />
                    </div>

                    <div className={styles.routeLine} />
                  </div>

                  <div
                    className={`${styles.routePoint} ${styles.destinationPoint}`}
                  >
                    <span>ARRIVAL</span>

                    <strong>{nextSchedule.destination}</strong>

                    <small>{formatTime(nextSchedule.arrival_time)}</small>
                  </div>
                </div>

                <div className={styles.nextTripFooter}>
                  <div>
                    <span>Travel Date</span>

                    <strong>{formatDate(nextSchedule.travel_date)}</strong>
                  </div>

                  <div>
                    <span>Bus</span>

                    <strong>{nextSchedule.bus_number}</strong>
                  </div>

                  <div>
                    <span>Bus Type</span>

                    <strong>{nextSchedule.bus_type || "Bus"}</strong>
                  </div>

                  <div>
                    <span>Schedule</span>

                    <strong>#{nextSchedule.schedule_id}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.emptyCard}>
                <div className={styles.emptyIcon}>
                  <FaRoute />
                </div>

                <h3>No upcoming trips</h3>

                <p>You currently have no upcoming driver assignments.</p>
              </div>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div>
                <span>ASSIGNED SCHEDULES</span>
                <h2>My Trips</h2>
              </div>

              <a href="/driver/trips" className={styles.countBadge}>
                {schedules.length} {schedules.length === 1 ? "Trip" : "Trips"}
              </a>
            </div>

            {loading ? (
              <div className={styles.loadingCard}>
                <div className={styles.spinner} />
                Loading trips...
              </div>
            ) : schedules.length === 0 ? (
              <div className={styles.emptyCard}>
                <div className={styles.emptyIcon}>
                  <FaRoute />
                </div>

                <h3>No assigned trips</h3>

                <p>
                  Your trips will appear here when an administrator assigns them
                  to you.
                </p>
              </div>
            ) : (
              <div className={styles.tripList}>
                {sortedSchedules.map((schedule) => {
                  const isToday =
                    getDateOnly(schedule.travel_date) === todayDate;

                  const shortDate = formatShortDate(schedule.travel_date);

                  return (
                    <article
                      key={schedule.schedule_id}
                      className={styles.tripCard}
                    >
                      <div className={styles.tripMain}>
                        <div className={styles.tripDateBox}>
                          <span>{isToday ? "TODAY" : "TRIP"}</span>

                          <strong>{shortDate.day}</strong>

                          <small>{shortDate.weekday}</small>
                        </div>

                        <div className={styles.tripRoute}>
                          <div>
                            <strong>{schedule.origin}</strong>

                            <span>{formatTime(schedule.departure_time)}</span>
                          </div>

                          <FaArrowRight />

                          <div>
                            <strong>{schedule.destination}</strong>

                            <span>{formatTime(schedule.arrival_time)}</span>
                          </div>
                        </div>

                        <div className={styles.tripBus}>
                          <FaBus />

                          <div>
                            <strong>{schedule.bus_number}</strong>

                            <span>{schedule.bus_type || "Bus"}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className={styles.nextTripDetailsButton}
                          onClick={() =>
                            handleTripDetails(schedule.schedule_id)
                          }
                        >
                          Details
                          <FaChevronRight />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section id="profile" className={styles.section}>
            <div className={styles.sectionHeader}>
              <div>
                <span>DRIVER ACCOUNT</span>
                <h2>My Profile</h2>
              </div>
            </div>

            <div className={styles.profileCard}>
              <div className={styles.profileAvatar}>{getInitials(user)}</div>

              <div className={styles.profileInfo}>
                <strong>
                  {user?.first_name || "Driver"} {user?.last_name || ""}
                </strong>

                <span>@{user?.username || "driver"}</span>
              </div>

              <div className={styles.profileRole}>
                <FaUserTie />
                Driver
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
