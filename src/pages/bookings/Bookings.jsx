import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaChair,
  FaCheckCircle,
  FaClock,
  FaExchangeAlt,
  FaTicketAlt,
  FaTimes,
  FaTrash,
} from "react-icons/fa";

import Bookingscss from "./Bookings.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000";

export default function Bookings() {
  const navigate = useNavigate();
  const { token, isLoggedIn, user } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [removedBookingIds, setRemovedBookingIds] = useState([]);
  const [activeFilter, setActiveFilter] = useState("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  const removedStorageKey = useMemo(() => {
    return `busroute_removed_bookings_${user?.username || "guest"}`;
  }, [user?.username]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(removedStorageKey);

      if (!stored) {
        setRemovedBookingIds([]);
        return;
      }

      const parsed = JSON.parse(stored);

      if (Array.isArray(parsed)) {
        setRemovedBookingIds(parsed.map(Number));
      } else {
        setRemovedBookingIds([]);
      }
    } catch {
      setRemovedBookingIds([]);
    }
  }, [removedStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(
        removedStorageKey,
        JSON.stringify(removedBookingIds),
      );
    } catch {
      return;
    }
  }, [removedBookingIds, removedStorageKey]);

  useEffect(() => {
    if (!isLoggedIn || !token) {
      setLoading(false);
      return;
    }

    const fetchBookings = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/bookings/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const responseText = await response.text();

        let data;

        try {
          data = JSON.parse(responseText);
        } catch {
          data = {
            message: responseText || "Failed to fetch bookings.",
          };
        }

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch bookings.");
        }

        setBookings(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("My bookings error:", error);
        setError(error.message || "Unable to load your bookings.");
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [isLoggedIn, token]);

  const visibleBookings = useMemo(() => {
    return bookings.filter(
      (booking) => !removedBookingIds.includes(Number(booking.booking_id)),
    );
  }, [bookings, removedBookingIds]);

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    const value = new Date(`${String(date).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(value.getTime())) {
      return String(date);
    }

    return value.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) {
      return "Not available";
    }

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

  const normalizeStatus = (status) => {
    return String(status || "")
      .trim()
      .toLowerCase();
  };

  const getStatusLabel = (status) => {
    const normalized = normalizeStatus(status);

    if (normalized === "confirmed") {
      return "Confirmed";
    }

    if (normalized === "cancelled" || normalized === "canceled") {
      return "Cancelled";
    }

    if (normalized === "completed") {
      return "Completed";
    }

    if (normalized === "pending") {
      return "Pending";
    }

    if (normalized === "paid") {
      return "Paid";
    }

    return status || "Unknown";
  };

  const getStatusClass = (status) => {
    const normalized = normalizeStatus(status);

    if (normalized === "confirmed" || normalized === "paid") {
      return Bookingscss.confirmed;
    }

    if (normalized === "cancelled" || normalized === "canceled") {
      return Bookingscss.cancelled;
    }

    if (normalized === "completed") {
      return Bookingscss.completed;
    }

    if (normalized === "pending") {
      return Bookingscss.pending;
    }

    return Bookingscss.otherStatus;
  };

  const isRoundTripBooking = (booking) => {
    const tripType = String(booking.trip_type || "").toLowerCase();

    if (tripType === "roundtrip" || tripType === "round-trip") {
      return true;
    }

    if (booking.return_leg) {
      return true;
    }

    if (Array.isArray(booking.legs) && booking.legs.length > 1) {
      return true;
    }

    if (
      Array.isArray(booking.booking_legs) &&
      booking.booking_legs.length > 1
    ) {
      return true;
    }

    return Boolean(
      booking.return_schedule_id ||
      booking.return_travel_date ||
      booking.return_origin ||
      booking.return_destination,
    );
  };

  const getBookingLegs = (booking) => {
    if (Array.isArray(booking.legs)) {
      return booking.legs;
    }

    if (Array.isArray(booking.booking_legs)) {
      return booking.booking_legs;
    }

    const departureLeg = {
      leg_type: "departure",
      schedule_id: booking.schedule_id || booking.departure_schedule_id || null,
      travel_date: booking.travel_date || booking.departure_date || null,
      origin: booking.origin || booking.departure_origin || null,
      destination: booking.destination || booking.departure_destination || null,
      departure_time:
        booking.departure_time || booking.departure_departure_time || null,
      arrival_time:
        booking.arrival_time || booking.departure_arrival_time || null,
      bus_number: booking.bus_number || booking.departure_bus_number || null,
      operator_name:
        booking.operator_name || booking.departure_operator_name || null,
      bus_type: booking.bus_type || booking.departure_bus_type || null,
      seats: booking.seats || booking.departure_seats || [],
      pickup_point:
        booking.pickup_point || booking.departure_pickup_point || null,
      pickup_time: booking.pickup_time || booking.departure_pickup_time || null,
      pickup_address:
        booking.pickup_address || booking.departure_pickup_address || null,
      dropoff_point:
        booking.dropoff_point || booking.departure_dropoff_point || null,
      dropoff_time:
        booking.dropoff_time || booking.departure_dropoff_time || null,
      dropoff_address:
        booking.dropoff_address || booking.departure_dropoff_address || null,
      fare: booking.fare || booking.departure_fare || null,
    };

    const hasReturn =
      booking.return_schedule_id ||
      booking.return_travel_date ||
      booking.return_origin ||
      booking.return_destination;

    if (!hasReturn) {
      return [departureLeg];
    }

    const returnLeg = {
      leg_type: "return",
      schedule_id: booking.return_schedule_id || null,
      travel_date: booking.return_travel_date || null,
      origin: booking.return_origin || null,
      destination: booking.return_destination || null,
      departure_time: booking.return_departure_time || null,
      arrival_time: booking.return_arrival_time || null,
      bus_number: booking.return_bus_number || null,
      operator_name: booking.return_operator_name || null,
      bus_type: booking.return_bus_type || null,
      seats: booking.return_seats || [],
      pickup_point: booking.return_pickup_point || null,
      pickup_time: booking.return_pickup_time || null,
      pickup_address: booking.return_pickup_address || null,
      dropoff_point: booking.return_dropoff_point || null,
      dropoff_time: booking.return_dropoff_time || null,
      dropoff_address: booking.return_dropoff_address || null,
      fare: booking.return_fare || null,
    };

    return [departureLeg, returnLeg];
  };

  const getLegSeats = (leg) => {
    if (!leg) {
      return [];
    }

    if (Array.isArray(leg.seats)) {
      return leg.seats;
    }

    if (Array.isArray(leg.selectedSeats)) {
      return leg.selectedSeats;
    }

    if (Array.isArray(leg.booking_seats)) {
      return leg.booking_seats
        .map((seat) => {
          if (typeof seat === "object") {
            return seat.seat_number || seat.seatNumber || seat.number;
          }

          return seat;
        })
        .filter(Boolean);
    }

    if (typeof leg.seats === "string") {
      return leg.seats
        .split(",")
        .map((seat) => seat.trim())
        .filter(Boolean);
    }

    return [];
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

  const getLegTimestamp = (leg, useArrival = false) => {
    if (!leg?.travel_date) {
      return 0;
    }

    const time = useArrival
      ? leg?.arrival_time || leg?.departure_time || "23:59"
      : leg?.departure_time || "23:59";

    const timestamp = new Date(
      `${String(leg.travel_date).slice(0, 10)}T${String(time).slice(0, 8)}`,
    ).getTime();

    return Number.isNaN(timestamp) ? 0 : timestamp;
  };

  const getBookingCreatedTimestamp = (booking) => {
    const value = booking?.booking_date || booking?.bookingDate || null;

    if (!value) {
      return 0;
    }

    const timestamp = new Date(value).getTime();

    return Number.isNaN(timestamp) ? 0 : timestamp;
  };

  const getUpcomingTimestamp = (booking) => {
    const legs = getBookingLegs(booking);

    if (!legs.length) {
      return 0;
    }

    const now = Date.now();

    const futureTimestamps = legs
      .map((leg) => getLegTimestamp(leg, false))
      .filter((timestamp) => timestamp > now);

    if (!futureTimestamps.length) {
      return 0;
    }

    return Math.min(...futureTimestamps);
  };

  const getCompletedTimestamp = (booking) => {
    const legs = getBookingLegs(booking);

    if (!legs.length) {
      return 0;
    }

    const now = Date.now();

    const completedTimestamps = legs
      .map((leg) => getLegTimestamp(leg, true))
      .filter((timestamp) => timestamp > 0 && timestamp < now);

    if (!completedTimestamps.length) {
      return 0;
    }

    return Math.max(...completedTimestamps);
  };

  const isBookingUpcoming = (booking) => {
    const status = normalizeStatus(booking.booking_status);

    if (
      status === "cancelled" ||
      status === "canceled" ||
      status === "completed" ||
      status === "refunded"
    ) {
      return false;
    }

    const legs = getBookingLegs(booking);

    if (!legs.length) {
      return status === "confirmed" || status === "pending";
    }

    return getUpcomingTimestamp(booking) > 0;
  };

  const isBookingCompleted = (booking) => {
    const status = normalizeStatus(booking.booking_status);

    if (status === "completed") {
      return true;
    }

    if (
      status === "cancelled" ||
      status === "canceled" ||
      status === "refunded"
    ) {
      return false;
    }

    const legs = getBookingLegs(booking);

    if (!legs.length) {
      return false;
    }

    const now = Date.now();

    return legs.every((leg) => {
      const arrivalTimestamp = getLegTimestamp(leg, true);

      return arrivalTimestamp > 0 && arrivalTimestamp < now;
    });
  };

  const isBookingCancelled = (booking) => {
    const status = normalizeStatus(booking.booking_status);

    return (
      status === "cancelled" || status === "canceled" || status === "refunded"
    );
  };

  const sortBookingsForFilter = (items) => {
    const sorted = [...items];

    if (activeFilter === "upcoming") {
      return sorted.sort((a, b) => {
        const first = getUpcomingTimestamp(a);

        const second = getUpcomingTimestamp(b);

        if (first !== second) {
          return first - second;
        }

        return getBookingCreatedTimestamp(b) - getBookingCreatedTimestamp(a);
      });
    }

    if (activeFilter === "completed") {
      return sorted.sort((a, b) => {
        const first = getCompletedTimestamp(a);

        const second = getCompletedTimestamp(b);

        if (first !== second) {
          return second - first;
        }

        return getBookingCreatedTimestamp(b) - getBookingCreatedTimestamp(a);
      });
    }

    if (activeFilter === "cancelled") {
      return sorted.sort(
        (a, b) => getBookingCreatedTimestamp(b) - getBookingCreatedTimestamp(a),
      );
    }

    return sorted.sort(
      (a, b) => getBookingCreatedTimestamp(b) - getBookingCreatedTimestamp(a),
    );
  };

  const filteredBookings = useMemo(() => {
    let items = [];

    if (activeFilter === "all") {
      items = visibleBookings;
    } else if (activeFilter === "upcoming") {
      items = visibleBookings.filter(isBookingUpcoming);
    } else if (activeFilter === "completed") {
      items = visibleBookings.filter(isBookingCompleted);
    } else if (activeFilter === "cancelled") {
      items = visibleBookings.filter(isBookingCancelled);
    }

    return sortBookingsForFilter(items);
  }, [visibleBookings, activeFilter]);

  const upcomingCount = useMemo(() => {
    return visibleBookings.filter(isBookingUpcoming).length;
  }, [visibleBookings]);

  const completedCount = useMemo(() => {
    return visibleBookings.filter(isBookingCompleted).length;
  }, [visibleBookings]);

  const cancelledCount = useMemo(() => {
    return visibleBookings.filter(isBookingCancelled).length;
  }, [visibleBookings]);

  const handleCancel = async (bookingId) => {
    try {
      setCancellingId(bookingId);

      setActionMessage(null);

      const response = await fetch(
        `${API_URL}/api/bookings/${bookingId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const responseText = await response.text();

      let data = {};

      try {
        data = JSON.parse(responseText);
      } catch {
        data = {
          message: responseText || "Unable to cancel booking.",
        };
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to cancel booking.");
      }

      setBookings((currentBookings) =>
        currentBookings.map((booking) =>
          Number(booking.booking_id) === Number(bookingId)
            ? {
                ...booking,
                booking_status: "cancelled",
              }
            : booking,
        ),
      );

      setConfirmAction(null);

      setActionMessage({
        type: "success",
        message: "Booking cancelled successfully.",
      });
    } catch (error) {
      console.error("Cancel booking error:", error);

      setConfirmAction(null);

      setActionMessage({
        type: "error",
        message: error.message || "Unable to cancel booking.",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const handleRemove = (bookingId) => {
    const numericBookingId = Number(bookingId);

    setRemovedBookingIds((currentIds) => {
      if (currentIds.includes(numericBookingId)) {
        return currentIds;
      }

      return [...currentIds, numericBookingId];
    });

    setConfirmAction(null);

    setActionMessage({
      type: "success",
      message: "Booking removed from My Bookings.",
    });
  };

  const buildConfirmationLeg = (leg) => {
    if (!leg) {
      return null;
    }

    const seats = getLegSeats(leg);

    return {
      bus: {
        operator: leg.operator_name || leg.operator || "Bus Operator",

        operator_name: leg.operator_name || leg.operator || "Bus Operator",

        busNumber: leg.bus_number || leg.busNumber || "",

        bus_number: leg.bus_number || leg.busNumber || "",

        type: leg.bus_type || leg.type || "Bus",

        bus_type: leg.bus_type || leg.type || "Bus",
      },

      scheduleId: leg.schedule_id || null,

      from: leg.origin || "",

      to: leg.destination || "",

      departureDate: leg.travel_date || "",

      departureTime: leg.departure_time || "",

      arrivalTime: leg.arrival_time || "",

      selectedSeats: seats,

      totalFare: Number(leg.fare) || 0,

      pickupPoint: leg.pickup_point || "",

      pickupAddress: leg.pickup_address || "",

      pickupTime: leg.pickup_time || "",

      dropoffPoint: leg.dropoff_point || "",

      dropoffAddress: leg.dropoff_address || "",

      dropoffTime: leg.dropoff_time || "",
    };
  };

  const handleViewTicket = (booking) => {
    const legs = getBookingLegs(booking);

    navigate("/booking-confirmation", {
      state: {
        bookingId: booking.booking_id,

        tripType: isRoundTripBooking(booking) ? "roundtrip" : "oneway",

        paymentMethod: booking.payment_method || "esewa",

        totalFare: Number(booking.total_fare) || 0,

        passenger: {
          fullName:
            booking.passenger_name ||
            booking.full_name ||
            booking.name ||
            booking.passenger?.fullName ||
            booking.passenger?.name ||
            "",

          mobile:
            booking.passenger_mobile ||
            booking.mobile ||
            booking.mobile_number ||
            booking.phone ||
            booking.passenger?.mobile ||
            "",

          email:
            booking.passenger_email ||
            booking.email ||
            booking.passenger?.email ||
            "",
        },

        departureLeg: buildConfirmationLeg(legs[0]),

        returnLeg: isRoundTripBooking(booking)
          ? buildConfirmationLeg(legs[1])
          : null,
      },
    });
  };

  if (!isLoggedIn) {
    return (
      <div className={Bookingscss.emptyPage}>
        <FaTicketAlt className={Bookingscss.emptyIcon} />

        <h2>Login required</h2>

        <p>Please login to view your bookings.</p>

        <button type="button" onClick={() => navigate("/login")}>
          Login
        </button>
      </div>
    );
  }

  return (
    <div className={Bookingscss.page}>
      <section className={Bookingscss.headerSection}>
        <div className={Bookingscss.container}>
          <span>BUSROUTE · ACCOUNT</span>

          <h1>My Bookings</h1>

          <p>View and manage your bus tickets and upcoming journeys.</p>
        </div>
      </section>

      <section className={Bookingscss.bookingSection}>
        <div className={Bookingscss.container}>
          {loading && (
            <div className={Bookingscss.message}>Loading your bookings...</div>
          )}

          {!loading && error && (
            <div className={Bookingscss.error}>{error}</div>
          )}

          {!loading && !error && (
            <>
              <div className={Bookingscss.stats}>
                <div className={Bookingscss.statCard}>
                  <FaTicketAlt />

                  <div>
                    <span>Total Bookings</span>

                    <strong>{visibleBookings.length}</strong>
                  </div>
                </div>

                <div className={Bookingscss.statCard}>
                  <FaCalendarAlt />

                  <div>
                    <span>Upcoming Trips</span>

                    <strong>{upcomingCount}</strong>
                  </div>
                </div>

                <div className={Bookingscss.statCard}>
                  <FaCheckCircle />

                  <div>
                    <span>Completed</span>

                    <strong>{completedCount}</strong>
                  </div>
                </div>

                <div className={Bookingscss.statCard}>
                  <FaTimes />

                  <div>
                    <span>Cancelled</span>

                    <strong>{cancelledCount}</strong>
                  </div>
                </div>
              </div>

              <div className={Bookingscss.filterBar}>
                <button
                  type="button"
                  className={
                    activeFilter === "upcoming" ? Bookingscss.activeFilter : ""
                  }
                  onClick={() => setActiveFilter("upcoming")}
                >
                  Upcoming
                  <span>{upcomingCount}</span>
                </button>

                <button
                  type="button"
                  className={
                    activeFilter === "completed" ? Bookingscss.activeFilter : ""
                  }
                  onClick={() => setActiveFilter("completed")}
                >
                  Completed
                  <span>{completedCount}</span>
                </button>

                <button
                  type="button"
                  className={
                    activeFilter === "cancelled" ? Bookingscss.activeFilter : ""
                  }
                  onClick={() => setActiveFilter("cancelled")}
                >
                  Cancelled
                  <span>{cancelledCount}</span>
                </button>

                <button
                  type="button"
                  className={
                    activeFilter === "all" ? Bookingscss.activeFilter : ""
                  }
                  onClick={() => setActiveFilter("all")}
                >
                  All
                  <span>{visibleBookings.length}</span>
                </button>
              </div>

              {visibleBookings.length === 0 && (
                <div className={Bookingscss.emptyPage}>
                  <FaTicketAlt className={Bookingscss.emptyIcon} />

                  <h2>No bookings yet</h2>

                  <p>You have not booked a bus ticket yet.</p>

                  <button type="button" onClick={() => navigate("/find-buses")}>
                    Find a Bus
                    <FaArrowRight />
                  </button>
                </div>
              )}

              {visibleBookings.length > 0 && filteredBookings.length === 0 && (
                <div className={Bookingscss.emptyPage}>
                  <FaTicketAlt className={Bookingscss.emptyIcon} />

                  <h2>No {activeFilter} bookings</h2>

                  <p>There are no bookings in this category.</p>

                  <button type="button" onClick={() => setActiveFilter("all")}>
                    View All Bookings
                  </button>
                </div>
              )}

              {filteredBookings.length > 0 && (
                <div className={Bookingscss.list}>
                  {filteredBookings.map((booking) => {
                    const legs = getBookingLegs(booking);

                    const departure = legs[0];

                    const returnLeg = legs[1];

                    const roundTrip = isRoundTripBooking(booking);

                    const departureSeats = sortSeats(getLegSeats(departure));

                    const returnSeats = sortSeats(getLegSeats(returnLeg));

                    const cancelled = isBookingCancelled(booking);

                    const completed = isBookingCompleted(booking);

                    const upcoming = isBookingUpcoming(booking);

                    const canCancel =
                      upcoming &&
                      !cancelled &&
                      !completed &&
                      normalizeStatus(booking.booking_status) === "confirmed";

                    const displayStatus = completed
                      ? "completed"
                      : cancelled
                        ? "cancelled"
                        : booking.booking_status;

                    return (
                      <article
                        key={booking.booking_id}
                        className={Bookingscss.bookingCard}
                      >
                        <div className={Bookingscss.cardTop}>
                          <div className={Bookingscss.ticketIcon}>
                            {roundTrip ? <FaExchangeAlt /> : <FaBus />}
                          </div>

                          <div className={Bookingscss.titleArea}>
                            <span>BOOKING #{booking.booking_id}</span>

                            <h2>
                              {departure?.origin || booking.origin || "Unknown"}

                              <FaArrowRight />

                              {departure?.destination ||
                                booking.destination ||
                                "Unknown"}
                            </h2>

                            {roundTrip && (
                              <small className={Bookingscss.roundTripLabel}>
                                Round Trip
                              </small>
                            )}
                          </div>

                          <div
                            className={`${Bookingscss.status} ${getStatusClass(
                              displayStatus,
                            )}`}
                          >
                            {getStatusLabel(displayStatus)}
                          </div>
                        </div>

                        <div className={Bookingscss.details}>
                          <div className={Bookingscss.detail}>
                            <FaBus />

                            <div>
                              <span>Bus</span>

                              <strong>
                                {departure?.operator_name ||
                                  booking.operator_name ||
                                  "BusRoute"}
                              </strong>

                              <small>
                                {departure?.bus_number ||
                                  booking.bus_number ||
                                  "Bus"}

                                {" · "}

                                {departure?.bus_type || booking.bus_type || ""}
                              </small>
                            </div>
                          </div>

                          <div className={Bookingscss.detail}>
                            <FaCalendarAlt />

                            <div>
                              <span>Departure Date</span>

                              <strong>
                                {formatDate(
                                  departure?.travel_date || booking.travel_date,
                                )}
                              </strong>
                            </div>
                          </div>

                          <div className={Bookingscss.detail}>
                            <FaClock />

                            <div>
                              <span>Departure</span>

                              <strong>
                                {formatTime(
                                  departure?.departure_time ||
                                    booking.departure_time,
                                )}
                              </strong>
                            </div>
                          </div>

                          <div className={Bookingscss.detail}>
                            <FaChair />

                            <div>
                              <span>Departure Seats</span>

                              <strong>
                                {departureSeats.length > 0
                                  ? departureSeats.join(", ")
                                  : "N/A"}
                              </strong>
                            </div>
                          </div>
                        </div>

                        {roundTrip && returnLeg && (
                          <div className={Bookingscss.returnSection}>
                            <div className={Bookingscss.returnHeader}>
                              <FaExchangeAlt />

                              <strong>Return Journey</strong>
                            </div>

                            <div className={Bookingscss.returnGrid}>
                              <div>
                                <span>Route</span>

                                <strong>
                                  {returnLeg.origin}

                                  <FaArrowRight />

                                  {returnLeg.destination}
                                </strong>
                              </div>

                              <div>
                                <span>Date</span>

                                <strong>
                                  {formatDate(returnLeg.travel_date)}
                                </strong>
                              </div>

                              <div>
                                <span>Departure</span>

                                <strong>
                                  {formatTime(returnLeg.departure_time)}
                                </strong>
                              </div>

                              <div>
                                <span>Seats</span>

                                <strong>
                                  {returnSeats.length > 0
                                    ? returnSeats.join(", ")
                                    : "N/A"}
                                </strong>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className={Bookingscss.cardBottom}>
                          <div>
                            <span>Payment</span>

                            <strong>{booking.payment_method || "N/A"}</strong>
                          </div>

                          <div>
                            <span>Total Fare</span>

                            <strong>
                              Rs.{" "}
                              {Number(booking.total_fare || 0).toLocaleString()}
                            </strong>
                          </div>

                          <button
                            type="button"
                            className={Bookingscss.viewButton}
                            onClick={() => handleViewTicket(booking)}
                          >
                            <FaTicketAlt />
                            View Ticket
                            <FaArrowRight />
                          </button>

                          {canCancel && (
                            <button
                              type="button"
                              className={Bookingscss.cancelButton}
                              disabled={cancellingId === booking.booking_id}
                              onClick={() =>
                                setConfirmAction({
                                  type: "cancel",
                                  bookingId: booking.booking_id,
                                })
                              }
                            >
                              <FaTimes />

                              {cancellingId === booking.booking_id
                                ? "Cancelling..."
                                : "Cancel Booking"}
                            </button>
                          )}

                          {cancelled && (
                            <button
                              type="button"
                              className={Bookingscss.removeButton}
                              onClick={() =>
                                setConfirmAction({
                                  type: "remove",
                                  bookingId: booking.booking_id,
                                })
                              }
                            >
                              <FaTrash />
                              Remove
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {actionMessage && (
        <div
          className={`${Bookingscss.actionMessage} ${
            actionMessage.type === "error"
              ? Bookingscss.actionMessageError
              : Bookingscss.actionMessageSuccess
          }`}
        >
          <span>{actionMessage.message}</span>

          <button
            type="button"
            onClick={() => setActionMessage(null)}
            aria-label="Close message"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {confirmAction && (
        <div
          className={Bookingscss.confirmOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setConfirmAction(null);
            }
          }}
        >
          <div className={Bookingscss.confirmModal}>
            <div className={Bookingscss.confirmIcon}>
              {confirmAction.type === "cancel" ? <FaTimes /> : <FaTrash />}
            </div>

            <h2>
              {confirmAction.type === "cancel"
                ? "Cancel Booking?"
                : "Remove Booking?"}
            </h2>

            <p>
              {confirmAction.type === "cancel"
                ? "Are you sure you want to cancel this booking?"
                : "Remove this cancelled booking from My Bookings?"}
            </p>

            <div className={Bookingscss.confirmActions}>
              <button
                type="button"
                className={Bookingscss.confirmNo}
                disabled={cancellingId !== null}
                onClick={() => setConfirmAction(null)}
              >
                No
              </button>

              <button
                type="button"
                className={Bookingscss.confirmYes}
                disabled={
                  confirmAction.type === "cancel" &&
                  cancellingId === confirmAction.bookingId
                }
                onClick={() => {
                  if (confirmAction.type === "cancel") {
                    handleCancel(confirmAction.bookingId);
                  } else {
                    handleRemove(confirmAction.bookingId);
                  }
                }}
              >
                {confirmAction.type === "cancel" &&
                cancellingId === confirmAction.bookingId
                  ? "Cancelling..."
                  : "Yes, Continue"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
