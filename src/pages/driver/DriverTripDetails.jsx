import React, { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaIdCard,
  FaMapMarkerAlt,
  FaPlay,
  FaRoute,
  FaStopCircle,
  FaTicketAlt,
  FaUser,
  FaSatellite,
} from "react-icons/fa";
import styles from "./DriverTripDetails.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000/api";
const APP_TIMEZONE = "Asia/Kathmandu";
const LOCATION_SEND_INTERVAL = 5000;

function getDateOnly(value) {
  if (!value) return "";

  const raw = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
}

function formatDate(value) {
  const dateOnly = getDateOnly(value);

  if (!dateOnly) return "Date unavailable";

  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "Not set";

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

function formatDateTime(value) {
  if (!value) return "Not recorded";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }

  return parsed.toLocaleString("en-US", {
    timeZone: APP_TIMEZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatStatus(value) {
  if (!value) return "Confirmed";

  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getInitials(user) {
  const first = user?.first_name?.charAt(0) || "";
  const last = user?.last_name?.charAt(0) || "";

  return `${first}${last}`.toUpperCase() || "DR";
}

export default function DriverTripDetails() {
  const navigate = useNavigate();
  const { scheduleId } = useParams();
  const { user, token, isLoggedIn, logout } = useAuth();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [operation, setOperation] = useState(null);
  const [operationLoading, setOperationLoading] = useState(true);
  const [operationActionLoading, setOperationActionLoading] = useState(false);
  const [operationError, setOperationError] = useState("");

  // GPS tracking state
  const [locationStatus, setLocationStatus] = useState("stopped");
  const [locationError, setLocationError] = useState("");
  const [lastLocationTime, setLastLocationTime] = useState("");

  const lastLocationSentRef = useRef(0);
  const sendingLocationRef = useRef(false);

  const fetchTripDetails = async () => {
    const response = await fetch(`${API_URL}/driver/trips/${scheduleId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load trip details.");
    }

    setTrip(data);
    setOperation(data.operation || null);
    setOperationLoading(false);
  };

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "driver") return;

    const loadTrip = async () => {
      try {
        setLoading(true);
        setError("");
        setOperationLoading(true);

        await fetchTripDetails();
      } catch (err) {
        console.error("Driver trip details error:", err);
        setError(err.message || "Unable to load trip details.");
      } finally {
        setLoading(false);
      }
    };

    loadTrip();
  }, [isLoggedIn, token, user?.role, scheduleId]);

  const passengerCount = trip?.passengerCount || 0;

  const pickupStops = useMemo(() => {
    return (trip?.stops || [])
      .filter((stop) => stop.stop_type === "pickup")
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [trip?.stops]);

  const dropoffStops = useMemo(() => {
    return (trip?.stops || [])
      .filter((stop) => stop.stop_type === "dropoff")
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [trip?.stops]);

  const travelDate = getDateOnly(trip?.schedule?.travel_date);

  const todayParts = new Intl.DateTimeFormat("en", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const todayYear = todayParts.find((part) => part.type === "year").value;
  const todayMonth = todayParts.find((part) => part.type === "month").value;
  const todayDay = todayParts.find((part) => part.type === "day").value;

  const todayDate = `${todayYear}-${todayMonth}-${todayDay}`;
  const isToday = travelDate === todayDate;

  const operationStatus = operation?.status || "not_started";

  // Start GPS tracking only while the trip is in progress.
  useEffect(() => {
    if (operationStatus !== "in_progress" || !token || !scheduleId) {
      setLocationStatus("stopped");
      setLocationError("");
      return;
    }

    if (!navigator.geolocation) {
      setLocationStatus("error");
      setLocationError("Your browser does not support GPS location tracking.");
      return;
    }

    let active = true;
    let watchId = null;

    setLocationStatus("requesting");
    setLocationError("");

    const sendLocation = async (position) => {
      if (!active || sendingLocationRef.current) return;

      const now = Date.now();

      if (now - lastLocationSentRef.current < LOCATION_SEND_INTERVAL) {
        return;
      }

      sendingLocationRef.current = true;
      lastLocationSentRef.current = now;

      try {
        const response = await fetch(
          `${API_URL}/driver/trips/${scheduleId}/location`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
            }),
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to send GPS location.");
        }

        if (active) {
          setLocationStatus("tracking");
          setLocationError("");
          setLastLocationTime(new Date().toLocaleTimeString());
        }
      } catch (err) {
        console.error("GPS upload error:", err);

        if (active) {
          setLocationStatus("error");
          setLocationError(
            err.message || "Unable to upload your GPS location.",
          );
        }
      } finally {
        sendingLocationRef.current = false;
      }
    };

    const handlePosition = (position) => {
      if (!active) return;

      sendLocation(position);
    };

    const handleLocationError = (geoError) => {
      if (!active) return;

      console.error("GPS location error:", geoError);

      let message = "Unable to access your current location.";

      if (geoError.code === 1) {
        message =
          "Location permission was denied. Please allow location access in your browser.";
      } else if (geoError.code === 2) {
        message =
          "Your current location is unavailable. Please check your device GPS.";
      } else if (geoError.code === 3) {
        message =
          "GPS location request timed out. Waiting for another location update.";
      }

      setLocationStatus("error");
      setLocationError(message);
    };

    watchId = navigator.geolocation.watchPosition(
      handlePosition,
      handleLocationError,
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 20000,
      },
    );

    return () => {
      active = false;

      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }

      setLocationStatus("stopped");
    };
  }, [operationStatus, scheduleId, token]);

  const handleStartTrip = async () => {
    if (operationActionLoading) return;

    try {
      setOperationActionLoading(true);
      setOperationError("");

      const response = await fetch(
        `${API_URL}/driver/trips/${scheduleId}/start`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to start trip.");
      }

      setOperation(data.operation || null);
    } catch (err) {
      console.error("Start trip error:", err);
      setOperationError(err.message || "Unable to start trip.");
    } finally {
      setOperationActionLoading(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (operationActionLoading) return;

    try {
      setOperationActionLoading(true);
      setOperationError("");

      const response = await fetch(
        `${API_URL}/driver/trips/${scheduleId}/complete`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to complete trip.");
      }

      setOperation(data.operation || null);
    } catch (err) {
      console.error("Complete trip error:", err);
      setOperationError(err.message || "Unable to complete trip.");
    } finally {
      setOperationActionLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/driver");
  };

  const handleLogout = () => {
    logout();

    navigate("/login", {
      replace: true,
    });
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
          <button type="button" className={styles.navLink} onClick={handleBack}>
            <FaRoute />
            <span>Dashboard</span>
          </button>

          <div className={styles.sectionTitle}>OPERATIONS</div>

          <button
            type="button"
            className={`${styles.navLink} ${styles.active}`}
          >
            <FaTicketAlt />
            <span>Trip Details</span>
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
          <FaTicketAlt />
          <span>Logout</span>
        </button>
      </aside>

      <div className={styles.main}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button
              type="button"
              className={styles.backButton}
              onClick={handleBack}
            >
              <FaArrowLeft />
            </button>

            <div>
              <span className={styles.headerLabel}>BUSROUTE DRIVER</span>
              <h1>Trip Details</h1>
            </div>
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
          {loading ? (
            <div className={styles.loadingCard}>
              <div className={styles.spinner} />
              Loading trip details...
            </div>
          ) : error ? (
            <div className={styles.errorCard}>
              <h2>Unable to load trip</h2>
              <p>{error}</p>

              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleBack}
              >
                Back to Dashboard
              </button>
            </div>
          ) : trip?.schedule ? (
            <>
              <section className={styles.tripHero}>
                <div>
                  <span className={styles.eyebrow}>ASSIGNED TRIP</span>

                  <h2>
                    {trip.schedule.origin}
                    <FaArrowRight />
                    {trip.schedule.destination}
                  </h2>

                  <p>Schedule #{trip.schedule.schedule_id}</p>
                </div>

                <div className={styles.statusBadge}>
                  <FaCheckCircle />
                  {formatStatus(trip.schedule.schedule_status)}
                </div>
              </section>

              <section className={styles.infoGrid}>
                <div className={styles.infoCard}>
                  <div className={styles.infoIcon}>
                    <FaCalendarAlt />
                  </div>
                  <div>
                    <span>Travel Date</span>
                    <strong>{formatDate(trip.schedule.travel_date)}</strong>
                  </div>
                </div>

                <div className={styles.infoCard}>
                  <div className={styles.infoIcon}>
                    <FaClock />
                  </div>
                  <div>
                    <span>Departure</span>
                    <strong>{formatTime(trip.schedule.departure_time)}</strong>
                  </div>
                </div>

                <div className={styles.infoCard}>
                  <div className={styles.infoIcon}>
                    <FaBus />
                  </div>
                  <div>
                    <span>Bus</span>
                    <strong>{trip.schedule.bus_number}</strong>
                    <small>{trip.schedule.bus_type || "Bus"}</small>
                  </div>
                </div>

                <div className={styles.infoCard}>
                  <div className={styles.infoIcon}>
                    <FaUser />
                  </div>
                  <div>
                    <span>Passengers</span>
                    <strong>{passengerCount}</strong>
                    <small>Confirmed seats</small>
                  </div>
                </div>
              </section>

              <section className={styles.operationSection}>
                <div className={styles.sectionHeader}>
                  <div>
                    <span>TRIP OPERATIONS</span>
                    <h2>Trip Status</h2>
                  </div>
                </div>

                {operationLoading ? (
                  <div className={styles.operationLoading}>
                    <div className={styles.spinner} />
                    Loading trip operation...
                  </div>
                ) : (
                  <div className={styles.operationCard}>
                    <div className={styles.operationStatusArea}>
                      <div
                        className={`${styles.operationStatusIcon} ${
                          operationStatus === "in_progress"
                            ? styles.operationStatusIconProgress
                            : operationStatus === "completed"
                              ? styles.operationStatusIconCompleted
                              : styles.operationStatusIconNotStarted
                        }`}
                      >
                        {operationStatus === "completed" ? (
                          <FaCheckCircle />
                        ) : operationStatus === "in_progress" ? (
                          <FaClock />
                        ) : (
                          <FaPlay />
                        )}
                      </div>

                      <div className={styles.operationStatusText}>
                        <span>STATUS</span>

                        <strong>
                          {operationStatus === "not_started"
                            ? "Not Started"
                            : operationStatus === "in_progress"
                              ? "In Progress"
                              : "Completed"}
                        </strong>

                        {!isToday && operationStatus === "not_started" && (
                          <small>
                            This trip can only be started on its travel date.
                          </small>
                        )}
                      </div>
                    </div>

                    <div className={styles.operationTimes}>
                      {operation?.started_at && (
                        <div>
                          <span>Started At</span>
                          <strong>
                            {formatDateTime(operation.started_at)}
                          </strong>
                        </div>
                      )}

                      {operation?.completed_at && (
                        <div>
                          <span>Completed At</span>
                          <strong>
                            {formatDateTime(operation.completed_at)}
                          </strong>
                        </div>
                      )}
                    </div>

                    <div className={styles.operationActions}>
                      {operationStatus === "not_started" && (
                        <button
                          type="button"
                          className={styles.startTripButton}
                          onClick={handleStartTrip}
                          disabled={operationActionLoading}
                        >
                          <FaPlay />
                          {operationActionLoading
                            ? "Starting..."
                            : "Start Trip"}
                        </button>
                      )}

                      {operationStatus === "in_progress" && (
                        <button
                          type="button"
                          className={styles.completeTripButton}
                          onClick={handleCompleteTrip}
                          disabled={operationActionLoading}
                        >
                          <FaStopCircle />
                          {operationActionLoading
                            ? "Completing..."
                            : "Complete Trip"}
                        </button>
                      )}

                      {operationStatus === "completed" && (
                        <div className={styles.completedOperationBadge}>
                          <FaCheckCircle />
                          Trip Completed
                        </div>
                      )}
                    </div>

                    {operationStatus === "in_progress" && (
                      <div className={styles.gpsPanel}>
                        <div className={styles.gpsIcon}>
                          <FaSatellite />
                        </div>

                        <div className={styles.gpsText}>
                          <strong>Live GPS Tracking</strong>

                          <span>
                            {locationStatus === "requesting"
                              ? "Waiting for location permission..."
                              : locationStatus === "tracking"
                                ? "Your location is being shared with BusRoute."
                                : locationStatus === "error"
                                  ? locationError
                                  : "GPS tracking is not active."}
                          </span>

                          {lastLocationTime && (
                            <small>
                              Last location sent: {lastLocationTime}
                            </small>
                          )}
                        </div>

                        <div
                          className={`${styles.gpsBadge} ${
                            locationStatus === "tracking"
                              ? styles.gpsBadgeActive
                              : locationStatus === "error"
                                ? styles.gpsBadgeError
                                : styles.gpsBadgeWaiting
                          }`}
                        >
                          {locationStatus === "tracking"
                            ? "Tracking"
                            : locationStatus === "error"
                              ? "GPS Error"
                              : "Waiting"}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {operationError && (
                  <div className={styles.operationError}>{operationError}</div>
                )}
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <div>
                    <span>VEHICLE</span>
                    <h2>Bus Information</h2>
                  </div>
                </div>

                <div className={styles.busCard}>
                  <div className={styles.busVisual}>
                    <FaBus />
                  </div>

                  <div className={styles.busDetails}>
                    <strong>{trip.schedule.bus_number}</strong>
                    <span>{trip.schedule.operator_name || "Bus Operator"}</span>
                  </div>

                  <div className={styles.busMeta}>
                    <div>
                      <span>Type</span>
                      <strong>{trip.schedule.bus_type || "Bus"}</strong>
                    </div>

                    <div>
                      <span>Total Seats</span>
                      <strong>{trip.schedule.total_seats || "—"}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <div>
                    <span>ROUTE</span>
                    <h2>Pickup & Drop-off Stops</h2>
                  </div>
                </div>

                <div className={styles.stopsGrid}>
                  <div className={styles.stopCard}>
                    <div className={styles.stopCardHeader}>
                      <FaMapMarkerAlt />
                      <h3>Pickup Points</h3>
                    </div>

                    {pickupStops.length === 0 ? (
                      <div className={styles.noData}>
                        No pickup points configured.
                      </div>
                    ) : (
                      <div className={styles.stopList}>
                        {pickupStops.map((stop, index) => (
                          <div key={stop.stop_id} className={styles.stopItem}>
                            <div className={styles.stopNumber}>{index + 1}</div>

                            <div>
                              <strong>{stop.stop_name}</strong>
                              {stop.address && <span>{stop.address}</span>}

                              {stop.stop_time && (
                                <small>{formatTime(stop.stop_time)}</small>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={styles.stopCard}>
                    <div className={styles.stopCardHeader}>
                      <FaMapMarkerAlt />
                      <h3>Drop-off Points</h3>
                    </div>

                    {dropoffStops.length === 0 ? (
                      <div className={styles.noData}>
                        No drop-off points configured.
                      </div>
                    ) : (
                      <div className={styles.stopList}>
                        {dropoffStops.map((stop, index) => (
                          <div key={stop.stop_id} className={styles.stopItem}>
                            <div className={styles.stopNumber}>{index + 1}</div>

                            <div>
                              <strong>{stop.stop_name}</strong>
                              {stop.address && <span>{stop.address}</span>}

                              {stop.stop_time && (
                                <small>{formatTime(stop.stop_time)}</small>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <div>
                    <span>PASSENGERS</span>
                    <h2>Passenger Manifest</h2>
                  </div>

                  <div className={styles.countBadge}>
                    {passengerCount}{" "}
                    {passengerCount === 1 ? "Passenger" : "Passengers"}
                  </div>
                </div>

                {trip.passengers.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <FaUser />
                    <h3>No confirmed passengers</h3>
                    <p>
                      There are currently no confirmed passengers for this trip.
                    </p>
                  </div>
                ) : (
                  <div className={styles.tableCard}>
                    <div className={styles.tableWrapper}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>Seat</th>
                            <th>Passenger</th>
                            <th>Pickup</th>
                            <th>Drop-off</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {trip.passengers.map((passenger) => (
                            <tr
                              key={`${passenger.booking_leg_id}-${passenger.seat_number}`}
                            >
                              <td>
                                <span className={styles.seatBadge}>
                                  {passenger.seat_number}
                                </span>
                              </td>

                              <td>
                                <div className={styles.passengerCell}>
                                  <strong>{passenger.passenger_name}</strong>
                                  {passenger.passenger_mobile && (
                                    <span>{passenger.passenger_mobile}</span>
                                  )}
                                </div>
                              </td>

                              <td>
                                <div className={styles.locationCell}>
                                  <strong>{passenger.pickup_point}</strong>
                                  {passenger.pickup_time && (
                                    <span>
                                      {formatTime(passenger.pickup_time)}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td>
                                <div className={styles.locationCell}>
                                  <strong>{passenger.dropoff_point}</strong>
                                  {passenger.dropoff_time && (
                                    <span>
                                      {formatTime(passenger.dropoff_time)}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td>
                                <span className={styles.confirmedBadge}>
                                  <FaCheckCircle />
                                  Confirmed
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>

              <section className={styles.tripFooter}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleBack}
                >
                  <FaArrowLeft />
                  Back to Dashboard
                </button>
              </section>
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
