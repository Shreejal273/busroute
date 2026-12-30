import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import QRCode from "react-qr-code";

import {
  FaArrowLeft,
  FaBus,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaMapMarkerAlt,
  FaPrint,
  FaTicketAlt,
  FaTimesCircle,
  FaUser,
} from "react-icons/fa";

import styles from "./BookingConfirmation.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000";

function normalizeSeats(seats) {
  if (!Array.isArray(seats)) {
    if (seats === null || seats === undefined || seats === "") {
      return [];
    }

    return [seats];
  }

  return seats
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

function normalizeLeg(leg) {
  if (!leg) return null;

  const operator =
    leg.operator ||
    leg.operator_name ||
    leg.operatorName ||
    leg.bus_operator ||
    leg.busOperator ||
    leg.bus?.operator ||
    leg.bus?.operator_name ||
    "";

  const busNumber =
    leg.busNumber ||
    leg.bus_number ||
    leg.bus?.busNumber ||
    leg.bus?.bus_number ||
    "";

  const busType =
    leg.busType ||
    leg.bus_type ||
    leg.type ||
    leg.bus?.type ||
    leg.bus?.bus_type ||
    "";

  return {
    ...leg,

    tripStatus:
      leg.tripStatus ??
      leg.trip_status ??
      leg.operationStatus ??
      leg.operation_status ??
      leg.schedule?.trip_status ??
      leg.schedule?.operation_status ??
      "",

    from:
      leg.from ||
      leg.origin ||
      leg.route_origin ||
      leg.routeOrigin ||
      leg.route?.origin ||
      "",

    to:
      leg.to ||
      leg.destination ||
      leg.route_destination ||
      leg.routeDestination ||
      leg.route?.destination ||
      "",

    departureDate:
      leg.departureDate ||
      leg.travelDate ||
      leg.travel_date ||
      leg.date ||
      leg.schedule?.travel_date ||
      "",

    departureTime:
      leg.departureTime ||
      leg.departure_time ||
      leg.schedule_departure_time ||
      leg.scheduleDepartureTime ||
      leg.schedule?.departure_time ||
      leg.time ||
      "",

    arrivalTime:
      leg.arrivalTime ||
      leg.arrival_time ||
      leg.schedule_arrival_time ||
      leg.scheduleArrivalTime ||
      leg.schedule?.arrival_time ||
      "",

    selectedSeats: normalizeSeats(
      leg.selectedSeats || leg.selected_seats || leg.seats || [],
    ),

    totalFare: leg.totalFare ?? leg.total_fare ?? leg.fare ?? 0,

    pickupPoint:
      leg.pickupPoint ||
      leg.pickup_point ||
      leg.pickup_stop_point ||
      leg.pickup_stop_name ||
      leg.pickupStopPoint ||
      leg.pickupStopName ||
      "",

    pickupAddress:
      leg.pickupAddress ||
      leg.pickup_address ||
      leg.pickup_stop_address ||
      leg.pickupStopAddress ||
      "",

    pickupTime:
      leg.pickupTime ||
      leg.pickup_time ||
      leg.pickup_stop_time ||
      leg.pickupStopTime ||
      "",

    dropoffPoint:
      leg.dropoffPoint ||
      leg.dropoff_point ||
      leg.dropoff_stop_point ||
      leg.dropoff_stop_name ||
      leg.dropoffStopPoint ||
      leg.dropoffStopName ||
      "",

    dropoffAddress:
      leg.dropoffAddress ||
      leg.dropoff_address ||
      leg.dropoff_stop_address ||
      leg.dropoffStopAddress ||
      "",

    dropoffTime:
      leg.dropoffTime ||
      leg.dropoff_time ||
      leg.dropoff_stop_time ||
      leg.dropoffStopTime ||
      "",

    bus: {
      ...(leg.bus || {}),
      operator,
      operator_name: operator,
      busNumber,
      bus_number: busNumber,
      type: busType,
      bus_type: busType,
    },
  };
}

function getDepartureFromApi(data) {
  if (data?.departureLeg) return data.departureLeg;

  if (data?.departure) return data.departure;

  if (Array.isArray(data?.legs)) {
    return (
      data.legs.find(
        (leg) =>
          String(leg?.leg_type || leg?.legType || "").toLowerCase() ===
          "departure",
      ) ||
      data.legs[0] ||
      null
    );
  }

  return null;
}

function getReturnFromApi(data) {
  if (data?.returnLeg) return data.returnLeg;

  if (data?.return) return data.return;

  if (Array.isArray(data?.legs)) {
    return (
      data.legs.find(
        (leg) =>
          String(leg?.leg_type || leg?.legType || "").toLowerCase() ===
          "return",
      ) || null
    );
  }

  return null;
}

function normalizeApiBooking(data) {
  const source = data?.booking || data;

  const departure = getDepartureFromApi(data) || getDepartureFromApi(source);

  const returnLeg = getReturnFromApi(data) || getReturnFromApi(source);

  const passenger = data?.passenger || source?.passenger || {};

  const passengerName =
    passenger?.name ||
    passenger?.fullName ||
    passenger?.full_name ||
    `${passenger?.firstName || ""} ${passenger?.lastName || ""}`.trim() ||
    passenger?.username ||
    source?.passenger_name ||
    data?.passenger_name ||
    "";

  const passengerMobile =
    passenger?.mobile ||
    passenger?.mobileNumber ||
    passenger?.phone ||
    source?.passenger_mobile ||
    data?.passenger_mobile ||
    "";

  const passengerEmail =
    passenger?.email ||
    passenger?.emailAddress ||
    source?.passenger_email ||
    data?.passenger_email ||
    "";

  return {
    ...source,

    bookingId:
      source?.bookingId ??
      source?.booking_id ??
      data?.bookingId ??
      data?.booking_id,

    bookingStatus:
      source?.bookingStatus ?? source?.booking_status ?? "confirmed",

    tripStatus:
      data?.tripStatus ??
      data?.trip_status ??
      source?.tripStatus ??
      source?.trip_status ??
      "",

    tripType:
      source?.tripType ??
      source?.trip_type ??
      (returnLeg ? "roundtrip" : "oneway"),

    paymentMethod:
      source?.payment?.method ??
      source?.paymentMethod ??
      source?.payment_method ??
      "esewa",

    paymentStatus:
      source?.payment?.status ??
      source?.paymentStatus ??
      source?.payment_status ??
      "",

    totalFare: source?.totalFare ?? source?.total_fare ?? 0,

    bookingDate: source?.bookingDate ?? source?.booking_date ?? "",

    passenger: {
      ...passenger,
      name: passengerName,
      fullName: passengerName,
      mobile: passengerMobile,
      email: passengerEmail,
    },

    departureLeg: normalizeLeg(departure),

    returnLeg: normalizeLeg(returnLeg),
  };
}

function normalizeStatus(status) {
  return String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function getLegStatus(leg) {
  if (!leg) return "";

  if (leg.historical_completed === true || leg.historicalCompleted === true) {
    return "completed";
  }

  return normalizeStatus(
    leg.tripStatus ||
      leg.trip_status ||
      leg.operationStatus ||
      leg.operation_status ||
      leg.schedule?.trip_status ||
      leg.schedule?.operation_status,
  );
}

function getDisplayStatus(booking) {
  const bookingStatus = normalizeStatus(
    booking?.bookingStatus || booking?.booking_status,
  );

  const backendTripStatus = normalizeStatus(
    booking?.tripStatus || booking?.trip_status,
  );

  if (
    bookingStatus === "cancelled" ||
    bookingStatus === "canceled" ||
    bookingStatus === "refunded"
  ) {
    return "cancelled";
  }

  if (backendTripStatus === "completed") {
    return "completed";
  }

  const legs = [booking?.departureLeg, booking?.returnLeg].filter(Boolean);

  const legStatuses = legs.map(getLegStatus);

  if (
    legStatuses.length > 0 &&
    legStatuses.every((status) => status === "completed")
  ) {
    return "completed";
  }

  if (
    backendTripStatus === "in_progress" ||
    legStatuses.some((status) => status === "in_progress")
  ) {
    return "in_progress";
  }

  if (bookingStatus === "completed" && legStatuses.every((status) => !status)) {
    return "completed";
  }

  return "confirmed";
}

export default function BookingConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();

  const { bookingId: routeBookingId } = useParams();

  const { token, isLoggedIn } = useAuth();

  const stateBooking = location.state?.booking || location.state || {};

  const requestedBookingId =
    routeBookingId || stateBooking.bookingId || stateBooking.booking_id || null;

  const [booking, setBooking] = useState(normalizeApiBooking(stateBooking));

  const [loading, setLoading] = useState(Boolean(requestedBookingId));

  const [error, setError] = useState("");

  useEffect(() => {
    if (!requestedBookingId) {
      setBooking(normalizeApiBooking(stateBooking));
      setLoading(false);
      return;
    }

    if (!isLoggedIn || !token) {
      setLoading(false);
      setError("Please login to view this ticket.");
      return;
    }

    let active = true;

    const fetchBooking = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/bookings/${requestedBookingId}`,
          {
            cache: "no-store",
            headers: {
              Authorization: `Bearer ${token}`,
              "Cache-Control": "no-cache",
            },
          },
        );

        const responseText = await response.text();

        let data = {};

        try {
          data = JSON.parse(responseText);
        } catch {
          data = {
            message: responseText || "Unable to load booking.",
          };
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load booking.");
        }

        if (active) {
          setBooking(normalizeApiBooking(data));
        }
      } catch (fetchError) {
        if (!active) return;

        console.error("Booking confirmation error:", fetchError);

        setError(fetchError.message || "Unable to load this ticket.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchBooking();

    return () => {
      active = false;
    };
  }, [requestedBookingId, token, isLoggedIn]);

  const {
    bookingId,
    tripType = "oneway",
    paymentMethod = "esewa",
    paymentStatus = "",
    totalFare = 0,
    passenger,
    departureLeg,
    returnLeg,
  } = booking;

  const displayStatus = getDisplayStatus(booking);

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsed = new Date(`${String(date).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
      return String(date);
    }

    return parsed.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "Not available";

    const [hours, minutes] = String(time).split(":").map(Number);

    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return String(time);
    }

    const date = new Date();

    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getPaymentLabel = (method) => {
    switch (String(method).toLowerCase()) {
      case "esewa":
        return "eSewa";
      case "khalti":
        return "Khalti";
      case "card":
        return "Debit / Credit Card";
      case "counter":
        return "Pay at Counter";
      case "cash":
        return "Cash";
      case "mock":
        return "Mock Payment";
      default:
        return method || "Not available";
    }
  };

  const sortSeats = (seats = []) => {
    return [...seats].sort((a, b) => {
      const numberA = Number(a);
      const numberB = Number(b);

      if (!Number.isNaN(numberA) && !Number.isNaN(numberB)) {
        return numberA - numberB;
      }

      return String(a).localeCompare(String(b));
    });
  };

  const getSeatNumbers = (seats = []) => {
    return sortSeats(normalizeSeats(seats).map((seat) => String(seat).trim()));
  };

  const isRoundTrip =
    ["roundtrip", "round_trip", "round-trip"].includes(
      String(tripType).toLowerCase(),
    ) && Boolean(returnLeg);

  const departureFare = Number(departureLeg?.totalFare || 0);

  const returnFare = Number(returnLeg?.totalFare || 0);

  const displayedTotal =
    Number(totalFare) > 0 ? Number(totalFare) : departureFare + returnFare;

  const qrData = JSON.stringify({
    bookingId: bookingId || null,
    tripType,
    status: displayStatus,
    departure: {
      from: departureLeg?.from || null,
      to: departureLeg?.to || null,
      travelDate: departureLeg?.departureDate || null,
      seatNumbers: departureLeg?.selectedSeats || [],
    },
    return: returnLeg
      ? {
          from: returnLeg.from || null,
          to: returnLeg.to || null,
          travelDate: returnLeg.departureDate || null,
          seatNumbers: returnLeg.selectedSeats || [],
        }
      : null,
    paymentMethod,
  });

  const handlePrint = () => {
    window.print();
  };

  const handleHome = () => {
    navigate("/");
  };

  const handleBookings = () => {
    navigate("/bookings");
  };

  const getStatusTitle = () => {
    if (displayStatus === "cancelled") {
      return "Your booking is cancelled";
    }

    if (displayStatus === "completed") {
      return "Your journey is completed";
    }

    if (displayStatus === "in_progress") {
      return "Your journey is in progress";
    }

    return "Your booking is confirmed";
  };

  const getStatusDescription = () => {
    if (displayStatus === "cancelled") {
      return "This booking has been cancelled and is no longer valid for travel.";
    }

    if (displayStatus === "completed") {
      return "This journey has been completed. You can keep this ticket for your booking records.";
    }

    if (displayStatus === "in_progress") {
      return "Your journey is currently in progress. Keep your booking ID and ticket available.";
    }

    return "Your ticket has been successfully created. Keep your booking ID and QR code available for your journey.";
  };

  const getStatusLabel = () => {
    if (displayStatus === "cancelled") {
      return "Cancelled";
    }

    if (displayStatus === "completed") {
      return "Completed";
    }

    if (displayStatus === "in_progress") {
      return "In Progress";
    }

    return "Confirmed";
  };

  const getStatusIcon = () => {
    if (displayStatus === "cancelled") {
      return <FaTimesCircle />;
    }

    if (displayStatus === "in_progress") {
      return <FaClock />;
    }

    return <FaCheckCircle />;
  };

  const getPaymentText = () => {
    if (displayStatus === "cancelled") {
      if (normalizeStatus(paymentStatus) === "refunded") {
        return "Payment Refunded";
      }

      return "Booking Cancelled";
    }

    return paymentMethod === "counter"
      ? "Reservation Confirmed"
      : "Payment Confirmed";
  };

  const renderJourney = (leg, title, isReturn = false) => {
    if (!leg) return null;

    const legBus = leg.bus || {};

    const seatNumbers = getSeatNumbers(leg.selectedSeats || []);

    return (
      <section
        className={`${styles.journeyCard} ${
          isReturn ? styles.returnJourney : ""
        }`}
      >
        <div className={styles.journeyHeader}>
          <div>
            <span className={styles.journeyLabel}>
              {isReturn ? "RETURN JOURNEY" : "DEPARTURE JOURNEY"}
            </span>

            <h2>{title}</h2>
          </div>

          <span className={styles.journeyBadge}>
            {isReturn ? "RETURN" : "OUTBOUND"}
          </span>
        </div>

        <div className={styles.operatorRow}>
          <div className={styles.operatorIcon}>
            <FaBus />
          </div>

          <div className={styles.operatorInfo}>
            <strong>
              {legBus.operator || legBus.operator_name || "Bus Operator"}
            </strong>

            <span>
              {legBus.type || legBus.bus_type || "Bus"}
              {(legBus.busNumber || legBus.bus_number) &&
                ` · ${legBus.busNumber || legBus.bus_number}`}
            </span>
          </div>
        </div>

        <div className={styles.routeRow}>
          <div className={styles.routePoint}>
            <span>FROM</span>
            <strong>{leg.from || "Not available"}</strong>
          </div>

          <div className={styles.routeConnector}>
            <span />
            <FaBus />
            <span />
          </div>

          <div className={styles.routePoint}>
            <span>TO</span>
            <strong>{leg.to || "Not available"}</strong>
          </div>
        </div>

        <div className={styles.infoGrid}>
          <div className={styles.infoItem}>
            <FaCalendarAlt />
            <div>
              <span>Travel Date</span>
              <strong>{formatDate(leg.departureDate)}</strong>
            </div>
          </div>

          <div className={styles.infoItem}>
            <FaClock />
            <div>
              <span>Departure</span>
              <strong>{formatTime(leg.departureTime)}</strong>
            </div>
          </div>

          <div className={styles.infoItem}>
            <FaClock />
            <div>
              <span>Arrival</span>
              <strong>{formatTime(leg.arrivalTime)}</strong>
            </div>
          </div>

          <div className={styles.infoItem}>
            <FaTicketAlt />
            <div>
              <span>
                {seatNumbers.length > 1 ? "Seat Numbers" : "Seat Number"}
              </span>
              <strong>
                {seatNumbers.length > 0
                  ? seatNumbers.join(", ")
                  : "Not available"}
              </strong>
            </div>
          </div>
        </div>

        {(leg.pickupPoint || leg.dropoffPoint) && (
          <div className={styles.stopGrid}>
            {leg.pickupPoint && (
              <div className={styles.stopCard}>
                <div className={styles.stopIcon}>
                  <FaMapMarkerAlt />
                </div>

                <div>
                  <span>Pickup Point</span>
                  <strong>{leg.pickupPoint}</strong>

                  {leg.pickupTime && (
                    <small>Pickup time: {formatTime(leg.pickupTime)}</small>
                  )}

                  {leg.pickupAddress && <small>{leg.pickupAddress}</small>}
                </div>
              </div>
            )}

            {leg.dropoffPoint && (
              <div className={styles.stopCard}>
                <div className={styles.stopIcon}>
                  <FaMapMarkerAlt />
                </div>

                <div>
                  <span>Drop-off Point</span>
                  <strong>{leg.dropoffPoint}</strong>

                  {leg.dropoffTime && (
                    <small>Drop-off time: {formatTime(leg.dropoffTime)}</small>
                  )}

                  {leg.dropoffAddress && <small>{leg.dropoffAddress}</small>}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    );
  };

  if (loading) {
    return (
      <main className={styles.page}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <FaTicketAlt />
          </div>

          <h1>Loading ticket</h1>
          <p>Please wait while we load your booking.</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.page}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <FaTicketAlt />
          </div>

          <h1>Unable to load ticket</h1>
          <p>{error}</p>

          <div className={styles.emptyActions}>
            <button type="button" onClick={handleBookings}>
              <FaArrowLeft />
              My Bookings
            </button>

            <button type="button" onClick={() => navigate("/find-buses")}>
              Find Buses
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!bookingId) {
    return (
      <main className={styles.page}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <FaTicketAlt />
          </div>

          <h1>Booking information not found</h1>

          <p>
            This booking confirmation cannot be displayed because the booking
            information is missing.
          </p>

          <div className={styles.emptyActions}>
            <button type="button" onClick={handleBookings}>
              <FaArrowLeft />
              My Bookings
            </button>

            <button type="button" onClick={() => navigate("/find-buses")}>
              Find Buses
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.topActions}>
          <button
            type="button"
            className={styles.backButton}
            onClick={handleBookings}
          >
            <FaArrowLeft />
            Back to My Bookings
          </button>

          <button
            type="button"
            className={styles.printButton}
            onClick={handlePrint}
          >
            <FaPrint />
            Print Ticket
          </button>
        </div>

        <section className={styles.confirmationHeader}>
          <div className={styles.successIcon}>{getStatusIcon()}</div>

          <div className={styles.confirmationText}>
            <span>
              BUSROUTE ·{" "}
              {displayStatus === "cancelled"
                ? "BOOKING CANCELLED"
                : displayStatus === "completed"
                  ? "JOURNEY COMPLETED"
                  : displayStatus === "in_progress"
                    ? "JOURNEY IN PROGRESS"
                    : "BOOKING CONFIRMED"}
            </span>

            <h1>{getStatusTitle()}</h1>
            <p>{getStatusDescription()}</p>
          </div>
        </section>

        <section className={styles.bookingBar}>
          <div>
            <span>BOOKING ID</span>
            <strong>#{bookingId}</strong>
          </div>

          <div>
            <span>TRIP TYPE</span>
            <strong>{isRoundTrip ? "Round Trip" : "One Way"}</strong>
          </div>

          <div>
            <span>PAYMENT</span>
            <strong>{getPaymentLabel(paymentMethod)}</strong>
          </div>

          <div>
            <span>STATUS</span>
            <strong className={styles.confirmedText}>{getStatusLabel()}</strong>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.mainColumn}>
            {renderJourney(departureLeg, "Departure", false)}

            {isRoundTrip && renderJourney(returnLeg, "Return", true)}

            <section className={styles.passengerCard}>
              <div className={styles.sectionHeader}>
                <div>
                  <span>PASSENGER</span>
                  <h2>Passenger Information</h2>
                </div>

                <FaUser />
              </div>

              <div className={styles.passengerGrid}>
                <div>
                  <span>Full Name</span>
                  <strong>
                    {passenger?.name ||
                      passenger?.fullName ||
                      passenger?.full_name ||
                      "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Mobile Number</span>
                  <strong>
                    {passenger?.mobile ||
                      passenger?.mobileNumber ||
                      passenger?.phone ||
                      "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Email Address</span>
                  <strong>
                    {passenger?.email ||
                      passenger?.emailAddress ||
                      "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Payment Method</span>
                  <strong>{getPaymentLabel(paymentMethod)}</strong>
                </div>
              </div>
            </section>
          </div>

          <aside className={styles.ticketColumn}>
            <section className={styles.qrCard}>
              <div className={styles.qrHeader}>
                <div>
                  <span>E-TICKET</span>

                  <strong>
                    {displayStatus === "cancelled"
                      ? "Booking cancelled"
                      : displayStatus === "completed"
                        ? "Journey completed"
                        : displayStatus === "in_progress"
                          ? "Journey in progress"
                          : "Scan to verify"}
                  </strong>
                </div>

                <FaTicketAlt />
              </div>

              <div className={styles.qrWrapper}>
                <QRCode
                  value={qrData}
                  size={190}
                  bgColor="#ffffff"
                  fgColor="#111827"
                />
              </div>

              <div className={styles.qrBookingId}>
                <span>BOOKING ID</span>
                <strong>#{bookingId}</strong>
              </div>

              <p>
                {displayStatus === "cancelled"
                  ? "This ticket is retained for your booking history."
                  : displayStatus === "completed"
                    ? "Keep this ticket for your travel records."
                    : "Present this QR code when boarding or when your ticket is checked."}
              </p>
            </section>

            <section className={styles.paymentCard}>
              <div className={styles.paymentHeader}>
                <span>TOTAL FARE</span>
                <FaTicketAlt />
              </div>

              <strong className={styles.totalFare}>
                Rs. {Number(displayedTotal).toLocaleString()}
              </strong>

              {isRoundTrip && (
                <div className={styles.fareBreakdown}>
                  <div>
                    <span>Departure</span>
                    <strong>Rs. {departureFare.toLocaleString()}</strong>
                  </div>

                  <div>
                    <span>Return</span>
                    <strong>Rs. {returnFare.toLocaleString()}</strong>
                  </div>
                </div>
              )}

              <div className={styles.paymentStatus}>
                {displayStatus === "cancelled" ? (
                  <FaTimesCircle />
                ) : (
                  <FaCheckCircle />
                )}

                <div>
                  <strong>{getPaymentText()}</strong>
                  <span>{getPaymentLabel(paymentMethod)}</span>
                </div>
              </div>
            </section>
          </aside>
        </div>

        <section className={styles.bottomActions}>
          <div>
            <strong>Need another ticket?</strong>
            <span>Continue exploring routes or manage your bookings.</span>
          </div>

          <div className={styles.bottomButtons}>
            <button
              type="button"
              className={styles.homeButton}
              onClick={handleHome}
            >
              Continue to Home
            </button>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleBookings}
            >
              My Bookings
            </button>

            <button
              type="button"
              className={styles.printButton}
              onClick={handlePrint}
            >
              <FaPrint />
              Print Ticket
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
