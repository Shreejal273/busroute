import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaCheckCircle,
  FaRedo,
  FaSearch,
  FaTicketAlt,
  FaTimesCircle,
  FaUser,
} from "react-icons/fa";

import styles from "./Dashboard.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000";
const APP_TIMEZONE = "Asia/Kathmandu";

function normalizeStatus(status) {
  return String(status || "")
    .trim()
    .toLowerCase();
}

function getLegs(booking) {
  if (Array.isArray(booking?.legs)) {
    return booking.legs;
  }

  if (Array.isArray(booking?.booking_legs)) {
    return booking.booking_legs;
  }

  return [];
}

function getLegType(leg) {
  return String(leg?.leg_type || leg?.legType || "")
    .trim()
    .toLowerCase();
}

function getDepartureLeg(booking) {
  const legs = getLegs(booking);

  return legs.find((leg) => getLegType(leg) === "departure") || legs[0] || null;
}

function getReturnLeg(booking) {
  const legs = getLegs(booking);

  return (
    legs.find((leg) => getLegType(leg) === "return") ||
    (legs.length > 1 ? legs[1] : null)
  );
}

function getTravelDate(leg) {
  return (
    leg?.travel_date ||
    leg?.travelDate ||
    leg?.date ||
    leg?.departure_date ||
    leg?.departureDate ||
    ""
  );
}

function getDepartureTime(leg) {
  return (
    leg?.departure_time ||
    leg?.departureTime ||
    leg?.schedule_departure_time ||
    leg?.scheduleDepartureTime ||
    leg?.departure ||
    ""
  );
}

function getArrivalTime(leg) {
  return (
    leg?.arrival_time ||
    leg?.arrivalTime ||
    leg?.schedule_arrival_time ||
    leg?.scheduleArrivalTime ||
    leg?.arrival ||
    ""
  );
}

function getOrigin(leg) {
  return (
    leg?.origin ||
    leg?.route_origin ||
    leg?.routeOrigin ||
    leg?.origin_name ||
    leg?.originName ||
    ""
  );
}

function getDestination(leg) {
  return (
    leg?.destination ||
    leg?.route_destination ||
    leg?.routeDestination ||
    leg?.destination_name ||
    leg?.destinationName ||
    ""
  );
}

function getOperator(leg) {
  return (
    leg?.operator_name ||
    leg?.operatorName ||
    leg?.operator ||
    leg?.bus_operator ||
    leg?.busOperator ||
    leg?.bus?.operator_name ||
    leg?.bus?.operatorName ||
    ""
  );
}

function getBusNumber(leg) {
  return (
    leg?.bus_number ||
    leg?.busNumber ||
    leg?.bus?.bus_number ||
    leg?.bus?.busNumber ||
    ""
  );
}

function getBusType(leg) {
  return (
    leg?.bus_type ||
    leg?.busType ||
    leg?.bus?.bus_type ||
    leg?.bus?.busType ||
    ""
  );
}

function getPickupPoint(leg) {
  return (
    leg?.pickup_stop_point ||
    leg?.pickupStopPoint ||
    leg?.pickup_stop_name ||
    leg?.pickupStopName ||
    leg?.pickup_point ||
    leg?.pickupPoint ||
    ""
  );
}

function getPickupAddress(leg) {
  return (
    leg?.pickup_stop_address ||
    leg?.pickupStopAddress ||
    leg?.pickup_address ||
    leg?.pickupAddress ||
    leg?.pickup_stop ||
    ""
  );
}

function getPickupTime(leg) {
  return leg?.pickup_time || leg?.pickupTime || "";
}

function getDropoffPoint(leg) {
  return (
    leg?.dropoff_stop_point ||
    leg?.dropoffStopPoint ||
    leg?.dropoff_stop_name ||
    leg?.dropoffStopName ||
    leg?.dropoff_point ||
    leg?.dropoffPoint ||
    ""
  );
}

function getDropoffAddress(leg) {
  return (
    leg?.dropoff_stop_address ||
    leg?.dropoffStopAddress ||
    leg?.dropoff_address ||
    leg?.dropoffAddress ||
    leg?.dropoff_stop ||
    ""
  );
}

function getDropoffTime(leg) {
  return leg?.dropoff_time || leg?.dropoffTime || "";
}

function getSeats(leg) {
  if (!Array.isArray(leg?.seats)) {
    return [];
  }

  return leg.seats
    .map((seat) => {
      if (typeof seat === "string" || typeof seat === "number") {
        return seat;
      }

      return (
        seat?.seat_number ?? seat?.seatNumber ?? seat?.number ?? seat?.seat
      );
    })
    .filter((seat) => seat !== undefined && seat !== null && seat !== "");
}

function getLegDateTime(leg, useArrival = false) {
  const travelDate = getTravelDate(leg);

  if (!travelDate) {
    return null;
  }

  const time = useArrival
    ? getArrivalTime(leg) || getDepartureTime(leg) || "23:59:59"
    : getDepartureTime(leg) || "23:59:59";

  const dateOnly = String(travelDate).slice(0, 10);
  const timeOnly = String(time).slice(0, 8);

  const value = new Date(`${dateOnly}T${timeOnly}`);

  if (!Number.isNaN(value.getTime())) {
    return value;
  }

  const fallback = new Date(`${dateOnly}T23:59:59`);

  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function getTodayDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function getLegTripStatus(leg) {
  return normalizeStatus(
    leg?.operation_status ||
      leg?.operationStatus ||
      leg?.trip_status ||
      leg?.tripStatus,
  );
}

function isCancelledBooking(booking) {
  const status = normalizeStatus(booking?.booking_status);

  return (
    status === "cancelled" || status === "canceled" || status === "refunded"
  );
}

function getBookingJourneys(booking) {
  const legs = getLegs(booking);

  return legs
    .map((leg) => {
      const departureDateTime = getLegDateTime(leg, false);
      const arrivalDateTime = getLegDateTime(leg, true);

      if (!departureDateTime) {
        return null;
      }

      return {
        booking,
        leg,
        departureDateTime,
        arrivalDateTime: arrivalDateTime || departureDateTime,
      };
    })
    .filter(Boolean);
}

function getAllJourneys(bookings) {
  return bookings
    .filter((booking) => !isCancelledBooking(booking))
    .flatMap(getBookingJourneys);
}

function getUpcomingJourneys(bookings) {
  const today = getTodayDate();

  return getAllJourneys(bookings)
    .filter((journey) => {
      const travelDate = String(getTravelDate(journey.leg)).slice(0, 10);
      const tripStatus = getLegTripStatus(journey.leg);

      return (
        travelDate >= today &&
        tripStatus !== "completed" &&
        tripStatus !== "cancelled" &&
        tripStatus !== "canceled"
      );
    })
    .sort(
      (a, b) => a.departureDateTime.getTime() - b.departureDateTime.getTime(),
    );
}

function isBookingUpcoming(booking) {
  if (isCancelledBooking(booking)) {
    return false;
  }

  const journeys = getBookingJourneys(booking);

  if (journeys.length === 0) {
    return false;
  }

  const now = Date.now();

  return journeys.some((journey) => journey.departureDateTime.getTime() >= now);
}

function isBookingCompleted(booking) {
  if (isCancelledBooking(booking)) {
    return false;
  }

  const journeys = getBookingJourneys(booking);

  if (journeys.length === 0) {
    return false;
  }

  const now = Date.now();

  return journeys.every((journey) => journey.arrivalDateTime.getTime() < now);
}

function isBookingCancelled(booking) {
  return isCancelledBooking(booking);
}

function formatDate(value) {
  if (!value) {
    return "Date unavailable";
  }

  const dateOnly = String(value).slice(0, 10);
  const date = new Date(`${dateOnly}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return String(value);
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

  const parts = String(value).split(":");

  if (parts.length < 2) {
    return String(value);
  }

  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);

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

function formatFare(value) {
  const number = Number(value || 0);

  return `Rs. ${number.toLocaleString()}`;
}

function getStatusClass(status) {
  const value = normalizeStatus(status);

  if (value === "confirmed") {
    return styles.confirmed;
  }

  if (value === "completed") {
    return styles.completed;
  }

  if (value === "cancelled" || value === "canceled") {
    return styles.cancelled;
  }

  if (value === "pending") {
    return styles.pending;
  }

  return styles.otherStatus;
}

function getStatusLabel(status) {
  const value = normalizeStatus(status);

  if (value === "confirmed") {
    return "Confirmed";
  }

  if (value === "completed") {
    return "Completed";
  }

  if (value === "cancelled" || value === "canceled") {
    return "Cancelled";
  }

  if (value === "pending") {
    return "Pending";
  }

  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "Unknown";
}

function createTicketState(booking) {
  const departureLeg = getDepartureLeg(booking);
  const returnLeg = getReturnLeg(booking);

  const passengerName =
    booking?.passenger_name ||
    booking?.passengerName ||
    `${booking?.first_name || ""} ${booking?.last_name || ""}`.trim() ||
    booking?.username ||
    "";

  const convertLeg = (leg) => {
    if (!leg) {
      return null;
    }

    return {
      ...leg,
      from: getOrigin(leg),
      to: getDestination(leg),
      departureDate: getTravelDate(leg),
      departureTime: getDepartureTime(leg),
      arrivalTime: getArrivalTime(leg),
      selectedSeats: getSeats(leg),
      totalFare: leg?.fare ?? leg?.total_fare ?? leg?.totalFare ?? 0,
      pickupPoint: getPickupPoint(leg),
      pickupAddress: getPickupAddress(leg),
      pickupTime: getPickupTime(leg),
      dropoffPoint: getDropoffPoint(leg),
      dropoffAddress: getDropoffAddress(leg),
      dropoffTime: getDropoffTime(leg),
      bus: {
        operator: getOperator(leg),
        operator_name: getOperator(leg),
        type: getBusType(leg),
        bus_type: getBusType(leg),
        busNumber: getBusNumber(leg),
        bus_number: getBusNumber(leg),
      },
    };
  };

  return {
    bookingId: booking?.booking_id ?? booking?.bookingId,
    tripType:
      booking?.trip_type ||
      booking?.tripType ||
      (returnLeg ? "roundtrip" : "oneway"),
    paymentMethod: booking?.payment_method || booking?.paymentMethod || "esewa",
    totalFare: booking?.total_fare ?? booking?.totalFare ?? 0,
    passenger: {
      name: passengerName,
      fullName: passengerName,
      mobile:
        booking?.passenger_mobile ||
        booking?.passengerMobile ||
        booking?.mobile ||
        "",
      email: booking?.passenger_email || booking?.passengerEmail || "",
    },
    departureLeg: convertLeg(departureLeg),
    returnLeg: convertLeg(returnLeg),
  };
}

export default function Dashboard() {
  const navigate = useNavigate();

  const { user, token, isLoggedIn } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(
    async (showLoader = false) => {
      if (!isLoggedIn || !token) {
        setLoading(false);
        return;
      }

      if (showLoader) {
        setLoading(true);
      }

      setError("");

      try {
        const bookingsResponse = await fetch(`${API_URL}/api/bookings/my`, {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${token}`,
            "Cache-Control": "no-cache",
          },
        });

        const bookingText = await bookingsResponse.text();

        let bookingData = [];

        try {
          bookingData = JSON.parse(bookingText);
        } catch {
          bookingData = [];
        }

        if (!bookingsResponse.ok) {
          throw new Error("Unable to load your booking information.");
        }

        setBookings(Array.isArray(bookingData) ? bookingData : []);
      } catch (loadError) {
        console.error("Dashboard load error:", loadError);

        setError(loadError.message || "Unable to load your dashboard.");
      } finally {
        setLoading(false);
      }
    },
    [isLoggedIn, token],
  );

  useEffect(() => {
    loadDashboard(true);

    const interval = setInterval(() => {
      loadDashboard(false);
    }, 15000);

    return () => clearInterval(interval);
  }, [loadDashboard]);

  const allUpcomingJourneys = useMemo(
    () => getUpcomingJourneys(bookings),
    [bookings],
  );

  const statistics = useMemo(
    () => ({
      total: bookings.length,
      upcoming: bookings.filter(isBookingUpcoming).length,
      completed: bookings.filter(isBookingCompleted).length,
      cancelled: bookings.filter(isBookingCancelled).length,
    }),
    [bookings],
  );

  const upcomingJourney = allUpcomingJourneys[0] || null;
  const upcomingBooking = upcomingJourney?.booking || null;
  const upcomingLeg = upcomingJourney?.leg || null;

  const isTodayJourney =
    upcomingLeg &&
    String(getTravelDate(upcomingLeg)).slice(0, 10) === getTodayDate();

  const recentBookings = useMemo(() => {
    return [...bookings]
      .sort((a, b) => {
        const first = new Date(
          a?.booking_date || a?.bookingDate || 0,
        ).getTime();

        const second = new Date(
          b?.booking_date || b?.bookingDate || 0,
        ).getTime();

        return second - first;
      })
      .slice(0, 4);
  }, [bookings]);

  const firstName =
    user?.first_name || user?.firstName || user?.username || "Passenger";

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await loadDashboard(false);
    } finally {
      setRefreshing(false);
    }
  };

  const handleViewTicket = (booking) => {
    const bookingId = booking?.booking_id ?? booking?.bookingId;

    if (!bookingId) {
      return;
    }

    navigate(`/booking-confirmation/${bookingId}`, {
      state: createTicketState(booking),
    });
  };

  if (!isLoggedIn) {
    return (
      <div className={styles.loginRequired}>
        <div className={styles.loginCard}>
          <FaUser className={styles.loginIcon} />
          <span className={styles.eyebrow}>BUSROUTE · MY ACCOUNT</span>
          <h1>Login Required</h1>
          <p>Please login to access your BusRoute dashboard.</p>

          <button type="button" onClick={() => navigate("/login")}>
            Login
            <FaArrowRight />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.container}>
        <section className={styles.dashboardHeader}>
          <div className={styles.headerText}>
            <span className={styles.eyebrow}>BUSROUTE · DASHBOARD</span>
            <h1>Welcome back, {firstName}</h1>
            <p>Manage your journeys, tickets and bookings from one place.</p>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.refreshButton}
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <FaRedo className={refreshing ? styles.spinning : ""} />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => navigate("/find-buses")}
            >
              <FaSearch />
              Find a Bus
            </button>
          </div>
        </section>

        {error && (
          <div className={styles.errorBanner}>
            <div>
              <strong>Dashboard data unavailable</strong>
              <span>{error}</span>
            </div>

            <button type="button" onClick={handleRefresh}>
              Retry
            </button>
          </div>
        )}

        <section className={styles.summaryBar}>
          <article className={styles.summaryItem}>
            <span className={styles.summaryIcon}>
              <FaTicketAlt />
            </span>

            <div>
              <span>Total Bookings</span>
              <strong>{loading ? "—" : statistics.total}</strong>
            </div>
          </article>

          <article className={styles.summaryItem}>
            <span className={styles.summaryIcon}>
              <FaCalendarAlt />
            </span>

            <div>
              <span>Upcoming</span>
              <strong>{loading ? "—" : statistics.upcoming}</strong>
            </div>
          </article>

          <article className={styles.summaryItem}>
            <span className={styles.summaryIcon}>
              <FaCheckCircle />
            </span>

            <div>
              <span>Completed</span>
              <strong>{loading ? "—" : statistics.completed}</strong>
            </div>
          </article>

          <article className={styles.summaryItem}>
            <span className={styles.summaryIconDanger}>
              <FaTimesCircle />
            </span>

            <div>
              <span>Cancelled</span>
              <strong>{loading ? "—" : statistics.cancelled}</strong>
            </div>
          </article>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.eyebrow}>NEXT JOURNEY</span>
              <h2>{isTodayJourney ? "Today's Trip" : "Upcoming Trip"}</h2>
            </div>

            {upcomingBooking && (
              <span className={styles.tripType}>
                {getReturnLeg(upcomingBooking) ? "Round Trip" : "One Way"}
              </span>
            )}
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner} />
              <p>Loading your next journey...</p>
            </div>
          ) : !upcomingBooking || !upcomingLeg ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <FaBus />
              </div>

              <h3>No upcoming journeys</h3>
              <p>You do not have any future bus journeys.</p>

              <button type="button" onClick={() => navigate("/find-buses")}>
                Search Buses
                <FaArrowRight />
              </button>
            </div>
          ) : (
            <div className={styles.upcomingContent}>
              <div className={styles.routeBlock}>
                <div className={styles.locationBlock}>
                  <span>FROM</span>
                  <strong>{getOrigin(upcomingLeg) || "Unknown"}</strong>
                  <small>
                    {formatDate(getTravelDate(upcomingLeg))} ·{" "}
                    {formatTime(getDepartureTime(upcomingLeg))}
                  </small>
                </div>

                <div className={styles.routeConnector}>
                  <span />
                  <div>
                    <FaBus />
                  </div>
                  <span />
                </div>

                <div
                  className={`${styles.locationBlock} ${styles.destinationBlock}`}
                >
                  <span>TO</span>
                  <strong>{getDestination(upcomingLeg) || "Unknown"}</strong>
                  <small>{getOperator(upcomingLeg) || "Bus Operator"}</small>
                </div>
              </div>

              <div className={styles.tripMeta}>
                <div>
                  <span>BUS</span>
                  <strong>{getBusNumber(upcomingLeg) || "Not assigned"}</strong>
                </div>

                <div>
                  <span>SEAT</span>
                  <strong>
                    {getSeats(upcomingLeg).length
                      ? getSeats(upcomingLeg).join(", ")
                      : "Not assigned"}
                  </strong>
                </div>

                <div>
                  <span>BOOKING</span>
                  <strong>#{upcomingBooking.booking_id}</strong>
                </div>

                <div>
                  <span>TOTAL FARE</span>
                  <strong>{formatFare(upcomingBooking.total_fare)}</strong>
                </div>
              </div>

              <div className={styles.upcomingFooter}>
                <div className={styles.statusGroup}>
                  <span>Status</span>

                  <strong
                    className={`${styles.status} ${getStatusClass(
                      upcomingBooking.booking_status,
                    )}`}
                  >
                    {getStatusLabel(upcomingBooking.booking_status)}
                  </strong>
                </div>

                <button
                  type="button"
                  className={styles.ticketButton}
                  onClick={() => handleViewTicket(upcomingBooking)}
                >
                  View Ticket
                  <FaArrowRight />
                </button>
              </div>
            </div>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.eyebrow}>ACTIVITY</span>
              <h2>Recent Bookings</h2>
            </div>

            <button
              type="button"
              className={styles.textButton}
              onClick={() => navigate("/bookings")}
            >
              View all
              <FaArrowRight />
            </button>
          </div>

          {loading ? (
            <div className={styles.recentLoading}>Loading bookings...</div>
          ) : recentBookings.length === 0 ? (
            <div className={styles.recentEmpty}>
              <FaTicketAlt />
              <p>Your bookings will appear here.</p>

              <button type="button" onClick={() => navigate("/find-buses")}>
                Find a Bus
                <FaArrowRight />
              </button>
            </div>
          ) : (
            <div className={styles.bookingList}>
              {recentBookings.map((booking) => {
                const leg = getDepartureLeg(booking);
                const bookingId = booking?.booking_id ?? booking?.bookingId;

                return (
                  <button
                    type="button"
                    key={bookingId}
                    className={styles.bookingRow}
                    onClick={() => handleViewTicket(booking)}
                  >
                    <div className={styles.bookingIcon}>
                      <FaTicketAlt />
                    </div>

                    <div className={styles.bookingInfo}>
                      <strong>
                        {getOrigin(leg) || "Unknown"} →{" "}
                        {getDestination(leg) || "Unknown"}
                      </strong>

                      <span>
                        Booking #{bookingId} · {formatDate(getTravelDate(leg))}
                      </span>
                    </div>

                    <div className={styles.bookingDetails}>
                      <strong>{formatFare(booking.total_fare)}</strong>

                      <span
                        className={`${styles.status} ${getStatusClass(
                          booking.booking_status,
                        )}`}
                      >
                        {getStatusLabel(booking.booking_status)}
                      </span>
                    </div>

                    <FaArrowRight className={styles.rowArrow} />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
