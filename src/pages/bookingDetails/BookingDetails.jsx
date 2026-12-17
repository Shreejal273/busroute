import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaBus,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaEnvelope,
  FaExclamationTriangle,
  FaMapMarkerAlt,
  FaPhone,
  FaRoute,
  FaTicketAlt,
  FaUser,
} from "react-icons/fa";

import styles from "./BookingDetails.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000";

function formatDate(value) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) {
    return "Not available";
  }

  if (typeof value === "string" && value.includes("T")) {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }

  return value;
}

function getPassengerName(data) {
  return (
    data?.passenger_name ||
    data?.passengerName ||
    data?.passenger?.fullName ||
    `${data?.passenger?.firstName || ""} ${
      data?.passenger?.lastName || ""
    }`.trim() ||
    "Not available"
  );
}

function getPassengerMobile(data) {
  return (
    data?.passenger_mobile ||
    data?.passengerMobile ||
    data?.passenger?.mobile ||
    "Not available"
  );
}

function getPassengerEmail(data) {
  return (
    data?.passenger_email ||
    data?.passengerEmail ||
    data?.passenger?.email ||
    "Not available"
  );
}

function getLegDate(leg) {
  return (
    leg?.travel_date ||
    leg?.travelDate ||
    leg?.departure_date ||
    leg?.departureDate
  );
}

function getDepartureTime(leg) {
  return (
    leg?.departure_time ||
    leg?.departureTime ||
    leg?.schedule_departure_time ||
    leg?.scheduleDepartureTime ||
    leg?.departure_datetime ||
    leg?.departureDateTime
  );
}

function getArrivalTime(leg) {
  return (
    leg?.arrival_time ||
    leg?.arrivalTime ||
    leg?.schedule_arrival_time ||
    leg?.scheduleArrivalTime ||
    leg?.arrival_datetime ||
    leg?.arrivalDateTime
  );
}

function getOrigin(leg) {
  return (
    leg?.origin ||
    leg?.route_origin ||
    leg?.routeOrigin ||
    leg?.origin_name ||
    leg?.originName ||
    "Not available"
  );
}

function getDestination(leg) {
  return (
    leg?.destination ||
    leg?.route_destination ||
    leg?.routeDestination ||
    leg?.destination_name ||
    leg?.destinationName ||
    "Not available"
  );
}

function getPickupPoint(leg) {
  return (
    leg?.pickup_stop_name ||
    leg?.pickupStopName ||
    leg?.pickup_point ||
    leg?.pickupPoint ||
    leg?.pickup_stop ||
    "Not available"
  );
}

function getDropoffPoint(leg) {
  return (
    leg?.dropoff_stop_name ||
    leg?.dropoffStopName ||
    leg?.dropoff_point ||
    leg?.dropoffPoint ||
    leg?.dropoff_stop ||
    "Not available"
  );
}

function getSeats(leg) {
  if (!Array.isArray(leg?.seats)) {
    return [];
  }

  return leg.seats
    .map((seat) => {
      if (typeof seat === "number" || typeof seat === "string") {
        return seat;
      }

      return (
        seat?.seat_number ?? seat?.seatNumber ?? seat?.number ?? seat?.seat
      );
    })
    .filter((seat) => seat !== undefined && seat !== null);
}

function getBusNumber(leg) {
  return (
    leg?.bus_number ||
    leg?.busNumber ||
    leg?.bus?.bus_number ||
    leg?.bus?.busNumber ||
    "Not available"
  );
}

function getBusType(leg) {
  return (
    leg?.bus_type ||
    leg?.busType ||
    leg?.bus?.bus_type ||
    leg?.bus?.busType ||
    "Not available"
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
    "Not available"
  );
}

function getFare(leg) {
  const fare = Number(leg?.fare);

  if (Number.isNaN(fare)) {
    return "0";
  }

  return fare.toLocaleString();
}

function getLegByType(data, type) {
  if (type === "departure") {
    return (
      data?.departure ||
      data?.legs?.find((leg) => leg?.leg_type === "departure") ||
      data?.legs?.find((leg) => leg?.legType === "departure") ||
      data?.legs?.[0] ||
      null
    );
  }

  return (
    data?.return ||
    data?.returnLeg ||
    data?.legs?.find((leg) => leg?.leg_type === "return") ||
    data?.legs?.find((leg) => leg?.legType === "return") ||
    null
  );
}

function normalizeBooking(data) {
  const departure = getLegByType(data, "departure");
  const returnLeg = getLegByType(data, "return");

  return {
    ...data,
    bookingId: data?.bookingId ?? data?.booking_id,
    bookingStatus: data?.bookingStatus ?? data?.booking_status,
    totalFare: data?.totalFare ?? data?.total_fare ?? 0,
    bookingDate: data?.bookingDate ?? data?.booking_date,
    paymentStatus:
      data?.payment?.status ?? data?.payment_status ?? "Not available",
    paymentMethod:
      data?.payment?.method ?? data?.payment_method ?? "Not available",
    passengerName: getPassengerName(data),
    passengerMobile: getPassengerMobile(data),
    passengerEmail: getPassengerEmail(data),
    tripType: data?.tripType ?? data?.trip_type ?? "oneway",
    departure,
    returnLeg,
  };
}

function getStatusClass(status) {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "confirmed") {
    return styles.confirmed;
  }

  if (normalized === "completed") {
    return styles.completed;
  }

  if (normalized === "cancelled") {
    return styles.cancelled;
  }

  if (normalized === "pending") {
    return styles.pending;
  }

  return "";
}

export default function BookingDetails() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { token, isLoggedIn } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || !token || !bookingId) {
      setLoading(false);
      return;
    }

    const fetchBooking = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/bookings/${bookingId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load booking details.");
        }

        setBooking(normalizeBooking(data));
      } catch (err) {
        console.error("Booking details error:", err);
        setError(err.message || "Unable to load booking details.");
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [bookingId, token, isLoggedIn]);

  const handleCancelBooking = async () => {
    if (!booking) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancelling(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/bookings/${booking.bookingId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel this booking.");
      }

      setBooking((current) => ({
        ...current,
        bookingStatus: "cancelled",
      }));
    } catch (err) {
      console.error("Cancel booking error:", err);
      setError(err.message || "Unable to cancel this booking.");
    } finally {
      setCancelling(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.emptyCard}>
            <div className={styles.emptyIcon}>
              <FaUser />
            </div>

            <h2>Login required</h2>

            <p>Please login to view your booking details.</p>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => navigate("/login")}
            >
              Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.loadingCard}>
            <div className={styles.spinner} />

            <h2>Loading booking details</h2>

            <p>Please wait while we load your booking.</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !booking) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <button
            type="button"
            className={styles.backButton}
            onClick={() => navigate("/bookings")}
          >
            <FaArrowLeft />
            Back to My Bookings
          </button>

          <div className={styles.emptyCard}>
            <div className={styles.emptyIcon}>
              <FaTicketAlt />
            </div>

            <h2>Unable to load booking</h2>

            <p>{error}</p>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => navigate("/bookings")}
            >
              View My Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.emptyCard}>
            <div className={styles.emptyIcon}>
              <FaTicketAlt />
            </div>

            <h2>Booking not found</h2>

            <p>We could not find this booking.</p>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => navigate("/bookings")}
            >
              View My Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  const departure = booking.departure;
  const returnLeg = booking.returnLeg;
  const isCancelled =
    String(booking.bookingStatus || "").toLowerCase() === "cancelled";

  const canCancel =
    !isCancelled &&
    String(booking.bookingStatus || "").toLowerCase() === "confirmed";

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => navigate("/bookings")}
        >
          <FaArrowLeft />
          Back to My Bookings
        </button>

        <div className={styles.pageHeader}>
          <div>
            <span className={styles.eyebrow}>BUSROUTE · BOOKING</span>

            <div className={styles.titleRow}>
              <h1>Booking Details</h1>

              <span
                className={`${styles.status} ${getStatusClass(
                  booking.bookingStatus,
                )}`}
              >
                {booking.bookingStatus || "Unknown"}
              </span>
            </div>

            <p>
              Booking ID #{booking.bookingId} · Booked{" "}
              {formatDate(booking.bookingDate)}
            </p>
          </div>

          <div className={styles.headerIcon}>
            <FaTicketAlt />
          </div>
        </div>

        {error && (
          <div className={styles.cancelCard}>
            <div>
              <FaExclamationTriangle />

              <div>
                <h3>Action failed</h3>
                <p>{error}</p>
              </div>
            </div>
          </div>
        )}

        <div className={styles.ticketHero}>
          <div className={styles.ticketHeroMain}>
            <div className={styles.ticketIcon}>
              <FaBus />
            </div>

            <div>
              <span className={styles.ticketLabel}>
                {booking.tripType === "roundtrip" ? "ROUND TRIP" : "ONE WAY"}
              </span>

              <h2>
                {getOrigin(departure)}
                <FaArrowLeft />
                {getDestination(departure)}
              </h2>

              <p>Booking #{booking.bookingId}</p>
            </div>
          </div>

          <div className={styles.ticketHeroFare}>
            <span>Total Fare</span>

            <strong>
              Rs. {Number(booking.totalFare || 0).toLocaleString()}
            </strong>
          </div>
        </div>

        <div className={styles.mainGrid}>
          <div className={styles.primaryColumn}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>DEPARTURE</span>

                  <h2>Journey Information</h2>
                </div>

                <FaRoute />
              </div>

              <div className={styles.routeDisplay}>
                <div className={styles.routePoint}>
                  <div className={styles.routeMarker}>
                    <FaMapMarkerAlt />
                  </div>

                  <div>
                    <span>From</span>

                    <strong>{getOrigin(departure)}</strong>

                    <small>Pickup: {getPickupPoint(departure)}</small>
                  </div>
                </div>

                <div className={styles.routeConnector}>
                  <span />
                  <FaArrowLeft />
                  <span />
                </div>

                <div className={styles.routePoint}>
                  <div className={styles.routeMarker}>
                    <FaMapMarkerAlt />
                  </div>

                  <div>
                    <span>To</span>

                    <strong>{getDestination(departure)}</strong>

                    <small>Dropoff: {getDropoffPoint(departure)}</small>
                  </div>
                </div>
              </div>

              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <FaCalendarAlt />

                  <div>
                    <span>Travel Date</span>

                    <strong>{formatDate(getLegDate(departure))}</strong>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <FaClock />

                  <div>
                    <span>Departure</span>

                    <strong>{formatTime(getDepartureTime(departure))}</strong>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <FaClock />

                  <div>
                    <span>Arrival</span>

                    <strong>{formatTime(getArrivalTime(departure))}</strong>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <FaTicketAlt />

                  <div>
                    <span>Seats</span>

                    <strong>
                      {getSeats(departure).length
                        ? getSeats(departure).join(", ")
                        : "Not available"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className={styles.vehicleGrid}>
                <div>
                  <span>Bus Number</span>

                  <strong>{getBusNumber(departure)}</strong>
                </div>

                <div>
                  <span>Bus Type</span>

                  <strong>{getBusType(departure)}</strong>
                </div>

                <div>
                  <span>Operator</span>

                  <strong>{getOperator(departure)}</strong>
                </div>

                <div>
                  <span>Fare</span>

                  <strong>Rs. {getFare(departure)}</strong>
                </div>
              </div>
            </div>

            {returnLeg && (
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <span className={styles.sectionEyebrow}>RETURN</span>

                    <h2>Return Journey</h2>
                  </div>

                  <FaRoute />
                </div>

                <div className={styles.returnRoute}>
                  <div>
                    <span>Route</span>

                    <strong>
                      {getOrigin(returnLeg)}
                      {" → "}
                      {getDestination(returnLeg)}
                    </strong>
                  </div>

                  <div>
                    <span>Date</span>

                    <strong>{formatDate(getLegDate(returnLeg))}</strong>
                  </div>

                  <div>
                    <span>Departure</span>

                    <strong>{formatTime(getDepartureTime(returnLeg))}</strong>
                  </div>

                  <div>
                    <span>Arrival</span>

                    <strong>{formatTime(getArrivalTime(returnLeg))}</strong>
                  </div>

                  <div>
                    <span>Seats</span>

                    <strong>
                      {getSeats(returnLeg).length
                        ? getSeats(returnLeg).join(", ")
                        : "Not available"}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>PASSENGER</span>

                  <h2>Passenger Information</h2>
                </div>

                <FaUser />
              </div>

              <div className={styles.passengerGrid}>
                <div className={styles.passengerItem}>
                  <div className={styles.passengerIcon}>
                    <FaUser />
                  </div>

                  <div>
                    <span>Name</span>

                    <strong>{booking.passengerName}</strong>
                  </div>
                </div>

                <div className={styles.passengerItem}>
                  <div className={styles.passengerIcon}>
                    <FaPhone />
                  </div>

                  <div>
                    <span>Mobile</span>

                    <strong>{booking.passengerMobile}</strong>
                  </div>
                </div>

                <div className={styles.passengerItem}>
                  <div className={styles.passengerIcon}>
                    <FaEnvelope />
                  </div>

                  <div>
                    <span>Email</span>

                    <strong>{booking.passengerEmail}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>PAYMENT</span>

                  <h2>Payment Information</h2>
                </div>

                <FaTicketAlt />
              </div>

              <div className={styles.paymentRows}>
                <div>
                  <span>Payment Status</span>

                  <strong className={styles.paymentStatus}>
                    {booking.paymentStatus}
                  </strong>
                </div>

                <div>
                  <span>Payment Method</span>

                  <strong>{booking.paymentMethod}</strong>
                </div>

                <div className={styles.totalRow}>
                  <span>Total Fare</span>

                  <strong>
                    Rs. {Number(booking.totalFare || 0).toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.sidebar}>
            <div className={styles.actionCard}>
              <div className={styles.actionIcon}>
                <FaTicketAlt />
              </div>

              <h3>Need your ticket?</h3>

              <p>
                Your booking has been confirmed. You can use your booking
                information when travelling.
              </p>

              <button
                type="button"
                className={styles.primaryButton}
                onClick={() =>
                  navigate(`/booking-confirmation`, {
                    state: {
                      booking,
                    },
                  })
                }
              >
                View Confirmation
                <FaArrowLeft
                  style={{
                    transform: "rotate(180deg)",
                  }}
                />
              </button>
            </div>

            {canCancel && (
              <div className={styles.cancelCard}>
                <div>
                  <FaExclamationTriangle />

                  <div>
                    <h3>Cancel this booking</h3>

                    <p>
                      Cancelling this booking will release your reserved seats.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCancelBooking}
                  disabled={cancelling}
                >
                  {cancelling ? "Cancelling..." : "Cancel Booking"}
                </button>
              </div>
            )}

            {isCancelled && (
              <div className={styles.cancelCard}>
                <div>
                  <FaCheckCircle />

                  <div>
                    <h3>Booking cancelled</h3>

                    <p>This booking has already been cancelled.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
