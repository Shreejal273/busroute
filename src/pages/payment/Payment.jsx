import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  FaArrowLeft,
  FaArrowRight,
  FaCheck,
  FaCreditCard,
  FaLock,
  FaMoneyBillWave,
  FaShieldAlt,
  FaWallet,
} from "react-icons/fa";

import Paymentcss from "./payment.module.css";

const API_URL = "http://localhost:5000";

export default function Payment() {
  const location = useLocation();
  const navigate = useNavigate();

  const bookingState = location.state || {};

  /*
  |--------------------------------------------------------------------------
  | BOOKING STATE
  |--------------------------------------------------------------------------
  */

  const {
    bus,
    scheduleId,

    from,
    to,

    departureDate,
    returnDate,

    departureTime,
    arrivalTime,

    selectedSeats = [],

    totalFare = 0,

    tripType = "oneway",

    passenger,

    pickupStopId,
    pickupPoint,
    pickupAddress,
    pickupTime,

    dropoffStopId,
    dropoffPoint,
    dropoffAddress,
    dropoffTime,

    departureLeg,
    returnLeg,

    legs: incomingLegs = [],

    ...restBookingState
  } = bookingState;

  const [paymentMethod, setPaymentMethod] = useState("esewa");

  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");

  const isRoundTrip = tripType === "roundtrip";

  /*
  |--------------------------------------------------------------------------
  | NORMALIZE BOOKING LEGS
  |--------------------------------------------------------------------------
  |
  | The application's canonical structure is:
  |
  | One-way:
  |
  |   legs = [
  |     departure
  |   ]
  |
  | Round-trip:
  |
  |   legs = [
  |     departure,
  |     return
  |   ]
  |
  |--------------------------------------------------------------------------
  */

  const bookingLegs = useMemo(() => {
    /*
    |--------------------------------------------------------------------------
    | ROUND-TRIP / EXPLICIT LEGS
    |--------------------------------------------------------------------------
    */

    if (departureLeg || returnLeg) {
      const normalized = [];

      if (departureLeg) {
        normalized.push({
          ...departureLeg,

          legType: "departure",
        });
      }

      if (returnLeg) {
        normalized.push({
          ...returnLeg,

          legType: "return",
        });
      }

      return normalized;
    }

    /*
    |--------------------------------------------------------------------------
    | NORMALIZED LEGS FROM BOOKING SUMMARY
    |--------------------------------------------------------------------------
    */

    if (Array.isArray(incomingLegs) && incomingLegs.length > 0) {
      return incomingLegs.map((leg, index) => ({
        ...leg,

        legType:
          leg.legType || leg.leg_type || (index === 0 ? "departure" : "return"),
      }));
    }

    /*
    |--------------------------------------------------------------------------
    | LEGACY ONE-WAY FALLBACK
    |--------------------------------------------------------------------------
    |
    | Keeps the existing one-way flow working.
    |--------------------------------------------------------------------------
    */

    if (
      scheduleId &&
      departureDate &&
      Array.isArray(selectedSeats) &&
      selectedSeats.length > 0
    ) {
      return [
        {
          legType: "departure",

          bus,

          scheduleId,

          from,
          to,

          travelDate: departureDate,

          departureTime,
          arrivalTime,

          selectedSeats,

          pickupStopId: pickupStopId || null,

          pickupPoint: pickupPoint || "",

          pickupAddress: pickupAddress || "",

          pickupTime: pickupTime || null,

          dropoffStopId: dropoffStopId || null,

          dropoffPoint: dropoffPoint || "",

          dropoffAddress: dropoffAddress || "",

          dropoffTime: dropoffTime || null,

          fare:
            Number(bus?.fare) ||
            Number(totalFare || 0) / Math.max(selectedSeats.length, 1),
        },
      ];
    }

    return [];
  }, [
    departureLeg,
    returnLeg,
    incomingLegs,

    scheduleId,
    departureDate,

    selectedSeats,

    bus,

    from,
    to,

    departureTime,
    arrivalTime,

    pickupStopId,
    pickupPoint,
    pickupAddress,
    pickupTime,

    dropoffStopId,
    dropoffPoint,
    dropoffAddress,
    dropoffTime,

    totalFare,
  ]);

  /*
  |--------------------------------------------------------------------------
  | GET DEPARTURE / RETURN LEG
  |--------------------------------------------------------------------------
  */

  const departureBookingLeg =
    bookingLegs.find(
      (leg) => leg.legType === "departure" || leg.leg_type === "departure",
    ) ||
    bookingLegs[0] ||
    null;

  const returnBookingLeg =
    bookingLegs.find(
      (leg) => leg.legType === "return" || leg.leg_type === "return",
    ) ||
    bookingLegs[1] ||
    null;

  /*
  |--------------------------------------------------------------------------
  | FORMATTERS
  |--------------------------------------------------------------------------
  */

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

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return String(date);
    }

    return parsedDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  /*
  |--------------------------------------------------------------------------
  | FARE HELPERS
  |--------------------------------------------------------------------------
  */

  const getLegFare = (leg) => {
    if (!leg) {
      return 0;
    }

    const fare = Number(leg.fare);

    if (!Number.isNaN(fare) && fare >= 0) {
      return fare;
    }

    const busFare = Number(leg.bus?.fare);

    if (!Number.isNaN(busFare) && busFare >= 0) {
      return busFare;
    }

    return 0;
  };

  const getLegSeats = (leg) => {
    if (!leg || !Array.isArray(leg.selectedSeats)) {
      return [];
    }

    return leg.selectedSeats;
  };

  const getLegTotal = (leg) => {
    const seats = getLegSeats(leg);

    return getLegFare(leg) * seats.length;
  };

  /*
  |--------------------------------------------------------------------------
  | TOTAL
  |--------------------------------------------------------------------------
  |
  | Never trust a stale total from the frontend.
  |
  | Calculate it from:
  |
  |   fare × seats
  |--------------------------------------------------------------------------
  */

  const calculatedTotal = bookingLegs.reduce(
    (sum, leg) => sum + getLegTotal(leg),
    0,
  );

  const displayTotal =
    calculatedTotal > 0 ? calculatedTotal : Number(totalFare || 0);

  /*
  |--------------------------------------------------------------------------
  | BUILD STATE FOR BACK NAVIGATION / CONFIRMATION
  |--------------------------------------------------------------------------
  */

  const buildBookingState = () => ({
    ...restBookingState,

    bus,

    scheduleId,

    from,
    to,

    departureDate,
    returnDate,

    departureTime,
    arrivalTime,

    selectedSeats,

    totalFare: displayTotal,

    tripType,

    passenger,

    pickupStopId,
    pickupPoint,
    pickupAddress,
    pickupTime,

    dropoffStopId,
    dropoffPoint,
    dropoffAddress,
    dropoffTime,

    departureLeg: departureBookingLeg,

    returnLeg: returnBookingLeg,

    legs: bookingLegs,
  });

  /*
  |--------------------------------------------------------------------------
  | VALIDATION
  |--------------------------------------------------------------------------
  */

  const validateBooking = () => {
    if (!passenger) {
      return (
        "Passenger information is missing. " +
        "Please return to passenger details."
      );
    }

    /*
    |--------------------------------------------------------------------------
    | DEPARTURE
    |--------------------------------------------------------------------------
    */

    if (!departureBookingLeg) {
      return "Departure journey is missing.";
    }

    if (!departureBookingLeg.scheduleId) {
      return "Departure schedule is missing.";
    }

    if (!departureBookingLeg.travelDate) {
      return "Departure travel date is missing.";
    }

    if (
      !Array.isArray(departureBookingLeg.selectedSeats) ||
      departureBookingLeg.selectedSeats.length === 0
    ) {
      return "No departure seats were selected.";
    }

    /*
    |--------------------------------------------------------------------------
    | ROUND-TRIP
    |--------------------------------------------------------------------------
    */

    if (isRoundTrip) {
      if (!returnBookingLeg) {
        return (
          "Return journey is missing. " +
          "Please go back and select your return bus and seats."
        );
      }

      if (!returnBookingLeg.scheduleId) {
        return "Return schedule is missing.";
      }

      if (!returnBookingLeg.travelDate) {
        return "Return travel date is missing.";
      }

      if (
        !Array.isArray(returnBookingLeg.selectedSeats) ||
        returnBookingLeg.selectedSeats.length === 0
      ) {
        return "No return seats were selected.";
      }
    }

    /*
    |--------------------------------------------------------------------------
    | EXACT LEG COUNT
    |--------------------------------------------------------------------------
    */

    if (isRoundTrip && bookingLegs.length !== 2) {
      return "Round-trip booking requires exactly two journeys.";
    }

    if (!isRoundTrip && bookingLegs.length !== 1) {
      return "One-way booking must contain exactly one journey.";
    }

    /*
    |--------------------------------------------------------------------------
    | FARE
    |--------------------------------------------------------------------------
    */

    if (!displayTotal || displayTotal <= 0) {
      return "Invalid booking fare.";
    }

    return "";
  };

  /*
  |--------------------------------------------------------------------------
  | PAYMENT / BOOKING
  |--------------------------------------------------------------------------
  */

  const handlePayment = async () => {
    setError("");

    /*
      |--------------------------------------------------------------------------
      | AUTH
      |--------------------------------------------------------------------------
      */

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Please login before completing your booking.");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    /*
      |--------------------------------------------------------------------------
      | VALIDATE
      |--------------------------------------------------------------------------
      */

    const validationError = validateBooking();

    if (validationError) {
      setError(validationError);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    setProcessing(true);

    try {
      /*
        |--------------------------------------------------------------------------
        | CONVERT FRONTEND LEGS TO BACKEND FORMAT
        |--------------------------------------------------------------------------
        */

      const apiLegs = bookingLegs.map((leg) => ({
        legType: leg.legType || leg.leg_type || "departure",

        scheduleId: Number(leg.scheduleId),

        travelDate: leg.travelDate,

        selectedSeats: Array.isArray(leg.selectedSeats)
          ? leg.selectedSeats
          : [],

        pickupStopId: leg.pickupStopId ? Number(leg.pickupStopId) : null,

        dropoffStopId: leg.dropoffStopId ? Number(leg.dropoffStopId) : null,

        pickupPoint: leg.pickupPoint || null,

        pickupTime: leg.pickupTime || null,

        dropoffPoint: leg.dropoffPoint || null,

        dropoffTime: leg.dropoffTime || null,

        fare: Number(getLegFare(leg)),
      }));

      /*
        |--------------------------------------------------------------------------
        | EXTRA SAFETY
        |--------------------------------------------------------------------------
        */

      if (!apiLegs.length) {
        throw new Error("No booking journeys were found.");
      }

      if (isRoundTrip && apiLegs.length !== 2) {
        throw new Error(
          "Round-trip booking is incomplete. Both departure and return journeys are required.",
        );
      }

      if (!isRoundTrip && apiLegs.length !== 1) {
        throw new Error(
          "One-way booking contains an invalid number of journeys.",
        );
      }

      /*
        |--------------------------------------------------------------------------
        | SEND ONE BOOKING REQUEST
        |--------------------------------------------------------------------------
        |
        | IMPORTANT:
        |
        | Round trip is NOT sent as two requests.
        |
        | One request creates:
        |
        |   bookings
        |        ↓
        |   departure booking_leg
        |        +
        |   return booking_leg
        |
        | inside one backend transaction.
        |--------------------------------------------------------------------------
        */

      const response = await fetch(`${API_URL}/api/bookings`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          /*
                |--------------------------------------------------------------
                | MAIN BOOKING INFORMATION
                |--------------------------------------------------------------
                */

          tripType,

          passenger,

          paymentMethod,

          totalFare: Number(displayTotal),

          /*
                |--------------------------------------------------------------
                | NEW LEG-AWARE STRUCTURE
                |--------------------------------------------------------------
                */

          legs: apiLegs,

          /*
                |--------------------------------------------------------------
                | LEGACY FIELDS
                |--------------------------------------------------------------
                |
                | Keep these temporarily so the existing backend / older
                | compatibility paths continue to work.
                |
                */

          scheduleId: departureBookingLeg
            ? Number(departureBookingLeg.scheduleId)
            : null,

          travelDate: departureBookingLeg?.travelDate || null,

          selectedSeats: departureBookingLeg?.selectedSeats || [],

          pickupStopId: departureBookingLeg?.pickupStopId
            ? Number(departureBookingLeg.pickupStopId)
            : null,

          dropoffStopId: departureBookingLeg?.dropoffStopId
            ? Number(departureBookingLeg.dropoffStopId)
            : null,
        }),
      });

      /*
        |--------------------------------------------------------------------------
        | RESPONSE
        |--------------------------------------------------------------------------
        */

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      /*
        |--------------------------------------------------------------------------
        | AUTH ERROR
        |--------------------------------------------------------------------------
        */

      if (response.status === 401) {
        localStorage.removeItem("token");

        localStorage.removeItem("user");

        setError("Your login session has expired. Please login again.");

        return;
      }

      /*
        |--------------------------------------------------------------------------
        | SEAT CONFLICT
        |--------------------------------------------------------------------------
        */

      if (response.status === 409) {
        const bookedSeats = Array.isArray(data.bookedSeats)
          ? data.bookedSeats
          : [];

        if (bookedSeats.length > 0) {
          setError(
            `Seat${bookedSeats.length > 1 ? "s" : ""} ${bookedSeats.join(
              ", ",
            )} ${
              bookedSeats.length > 1 ? "are" : "is"
            } already booked. Please return to seat selection.`,
          );
        } else {
          setError(data.message || "Some selected seats are already booked.");
        }

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        return;
      }

      /*
        |--------------------------------------------------------------------------
        | OTHER SERVER ERROR
        |--------------------------------------------------------------------------
        */

      if (!response.ok) {
        throw new Error(data.message || "Failed to create booking.");
      }

      /*
        |--------------------------------------------------------------------------
        | BOOKING ID
        |--------------------------------------------------------------------------
        */

      if (!data.bookingId) {
        throw new Error("Booking was created, but no booking ID was returned.");
      }

      /*
        |--------------------------------------------------------------------------
        | SUCCESS
        |--------------------------------------------------------------------------
        */

      navigate("/booking-confirmation", {
        state: {
          ...buildBookingState(),

          bookingId: data.bookingId,

          paymentMethod,

          /*
                Keep the exact legs that were submitted.
              */

          legs: bookingLegs,
        },
      });
    } catch (error) {
      console.error("Payment / booking error:", error);

      setError(
        error.message || "Unable to complete the booking. Please try again.",
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } finally {
      setProcessing(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | BACK TO REVIEW
  |--------------------------------------------------------------------------
  */

  const handleBack = () => {
    if (processing) {
      return;
    }

    navigate("/booking-summary", {
      state: buildBookingState(),
    });
  };

  /*
  |--------------------------------------------------------------------------
  | EMPTY STATE
  |--------------------------------------------------------------------------
  */

  if (!bookingLegs.length || !passenger) {
    return (
      <main className={Paymentcss.page}>
        <div className={Paymentcss.emptyPage}>
          <h2>Booking information not found</h2>

          <p>
            Please return to the booking summary and make sure your journey and
            passenger information are complete.
          </p>

          <button type="button" onClick={() => navigate("/booking-summary")}>
            <FaArrowLeft />
            Back to Review
          </button>
        </div>
      </main>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | JOURNEY CARD
  |--------------------------------------------------------------------------
  */

  const renderLeg = (leg, title) => {
    if (!leg) {
      return null;
    }

    const legBus = leg.bus || {};

    const legFrom = leg.from || legBus.from || "";

    const legTo = leg.to || legBus.to || "";

    const legDepartureTime =
      leg.departureTime || legBus.departureTime || legBus.departure || null;

    const legArrivalTime =
      leg.arrivalTime || legBus.arrivalTime || legBus.arrival || null;

    const legSeats = getLegSeats(leg)
      .slice()
      .sort((a, b) => Number(a) - Number(b));

    return (
      <div className={Paymentcss.journeyBlock}>
        {/* TITLE */}

        <div className={Paymentcss.journeyTitle}>
          <div className={Paymentcss.journeyTitleLeft}>
            <span>{title}</span>

            <small>
              {legSeats.length} {legSeats.length === 1 ? "seat" : "seats"}
            </small>
          </div>

          <strong>Rs. {getLegTotal(leg).toLocaleString()}</strong>
        </div>

        {/* OPERATOR */}

        <div className={Paymentcss.operator}>
          <div className={Paymentcss.busIcon}>
            <FaMoneyBillWave />
          </div>

          <div>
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

        {/* ROUTE */}

        <div className={Paymentcss.route}>
          <div className={Paymentcss.routePoint}>
            <span>FROM</span>

            <strong>{legFrom || "Not available"}</strong>
          </div>

          <div className={Paymentcss.routeArrow}>
            <FaArrowRight />
          </div>

          <div className={Paymentcss.routePoint}>
            <span>TO</span>

            <strong>{legTo || "Not available"}</strong>
          </div>
        </div>

        {/* TIME */}

        <div className={Paymentcss.timeGrid}>
          <div>
            <span>DEPARTURE</span>

            <strong>{formatTime(legDepartureTime)}</strong>
          </div>

          <div>
            <span>ARRIVAL</span>

            <strong>{formatTime(legArrivalTime)}</strong>
          </div>
        </div>

        {/* DETAILS */}

        <div className={Paymentcss.details}>
          <div className={Paymentcss.detail}>
            <span>Travel Date</span>

            <strong>{formatDate(leg.travelDate)}</strong>
          </div>

          <div className={Paymentcss.detail}>
            <span>Selected Seats</span>

            <strong>
              {legSeats.length > 0 ? legSeats.join(", ") : "Not available"}
            </strong>
          </div>

          {leg.pickupPoint && (
            <div className={Paymentcss.detail}>
              <span>Pickup Point</span>

              <strong>{leg.pickupPoint}</strong>

              {leg.pickupTime && (
                <small>Pickup time: {formatTime(leg.pickupTime)}</small>
              )}

              {leg.pickupAddress && <small>{leg.pickupAddress}</small>}
            </div>
          )}

          {leg.dropoffPoint && (
            <div className={Paymentcss.detail}>
              <span>Drop-off Point</span>

              <strong>{leg.dropoffPoint}</strong>

              {leg.dropoffTime && (
                <small>Drop-off time: {formatTime(leg.dropoffTime)}</small>
              )}

              {leg.dropoffAddress && <small>{leg.dropoffAddress}</small>}
            </div>
          )}
        </div>

        {/* LEG FARE */}

        <div className={Paymentcss.legFare}>
          <span>Journey Fare</span>

          <strong>Rs. {getLegTotal(leg).toLocaleString()}</strong>
        </div>
      </div>
    );
  };

  /*
  |--------------------------------------------------------------------------
  | PAGE
  |--------------------------------------------------------------------------
  */

  return (
    <main className={Paymentcss.page}>
      {/* HEADER */}

      <header className={Paymentcss.headerSection}>
        <div className={Paymentcss.container}>
          <button
            type="button"
            className={Paymentcss.backButton}
            onClick={handleBack}
            disabled={processing}
          >
            <FaArrowLeft />
            Back to Review
          </button>

          <div className={Paymentcss.heading}>
            <span>BUSROUTE · PAYMENT</span>

            <h1>Complete Your Booking</h1>

            <p>Choose your payment method and confirm your journey.</p>
          </div>
        </div>
      </header>

      {/* PAYMENT SECTION */}

      <section className={Paymentcss.paymentSection}>
        <div className={Paymentcss.container}>
          <div className={Paymentcss.layout}>
            {/* LEFT */}

            <div className={Paymentcss.leftColumn}>
              <div className={Paymentcss.card}>
                <div className={Paymentcss.cardHeader}>
                  <div>
                    <span>PAYMENT METHOD</span>

                    <h2>Choose how you want to pay</h2>

                    <p>Select one of the available payment methods.</p>
                  </div>

                  <div className={Paymentcss.paymentIcon}>
                    <FaCreditCard />
                  </div>
                </div>

                {/* PAYMENT METHODS */}

                <div className={Paymentcss.methods}>
                  {/* ESEWA */}

                  <button
                    type="button"
                    className={
                      paymentMethod === "esewa"
                        ? Paymentcss.selectedMethod
                        : Paymentcss.method
                    }
                    onClick={() => {
                      setPaymentMethod("esewa");

                      setError("");
                    }}
                    disabled={processing}
                  >
                    <div className={Paymentcss.methodIcon}>
                      <FaWallet />
                    </div>

                    <div className={Paymentcss.methodText}>
                      <strong>eSewa</strong>

                      <span>Pay using your eSewa wallet</span>
                    </div>

                    {paymentMethod === "esewa" && (
                      <div className={Paymentcss.checkIcon}>
                        <FaCheck />
                      </div>
                    )}
                  </button>

                  {/* KHALTI */}

                  <button
                    type="button"
                    className={
                      paymentMethod === "khalti"
                        ? Paymentcss.selectedMethod
                        : Paymentcss.method
                    }
                    onClick={() => {
                      setPaymentMethod("khalti");

                      setError("");
                    }}
                    disabled={processing}
                  >
                    <div className={Paymentcss.methodIcon}>
                      <FaWallet />
                    </div>

                    <div className={Paymentcss.methodText}>
                      <strong>Khalti</strong>

                      <span>Pay using your Khalti wallet</span>
                    </div>

                    {paymentMethod === "khalti" && (
                      <div className={Paymentcss.checkIcon}>
                        <FaCheck />
                      </div>
                    )}
                  </button>

                  {/* CARD */}

                  <button
                    type="button"
                    className={
                      paymentMethod === "card"
                        ? Paymentcss.selectedMethod
                        : Paymentcss.method
                    }
                    onClick={() => {
                      setPaymentMethod("card");

                      setError("");
                    }}
                    disabled={processing}
                  >
                    <div className={Paymentcss.methodIcon}>
                      <FaCreditCard />
                    </div>

                    <div className={Paymentcss.methodText}>
                      <strong>Debit / Credit Card</strong>

                      <span>Pay using your bank card</span>
                    </div>

                    {paymentMethod === "card" && (
                      <div className={Paymentcss.checkIcon}>
                        <FaCheck />
                      </div>
                    )}
                  </button>

                  {/* COUNTER */}

                  <button
                    type="button"
                    className={
                      paymentMethod === "counter"
                        ? Paymentcss.selectedMethod
                        : Paymentcss.method
                    }
                    onClick={() => {
                      setPaymentMethod("counter");

                      setError("");
                    }}
                    disabled={processing}
                  >
                    <div className={Paymentcss.methodIcon}>
                      <FaMoneyBillWave />
                    </div>

                    <div className={Paymentcss.methodText}>
                      <strong>Pay at Counter</strong>

                      <span>Pay directly at the bus counter</span>
                    </div>

                    {paymentMethod === "counter" && (
                      <div className={Paymentcss.checkIcon}>
                        <FaCheck />
                      </div>
                    )}
                  </button>
                </div>

                {/* ERROR */}

                {error && <div className={Paymentcss.error}>{error}</div>}

                {/* SECURITY */}

                <div className={Paymentcss.security}>
                  <div className={Paymentcss.securityIcon}>
                    <FaLock />
                  </div>

                  <div>
                    <strong>Secure Booking</strong>

                    <span>
                      Your booking information is securely processed and
                      protected.
                    </span>
                  </div>

                  <FaShieldAlt className={Paymentcss.securityShield} />
                </div>
              </div>
            </div>

            {/* RIGHT SUMMARY */}

            <aside className={Paymentcss.summaryCard}>
              <div className={Paymentcss.summaryHeader}>
                <div>
                  <span>BOOKING SUMMARY</span>

                  <h2>Your Journey</h2>
                </div>

                <div className={Paymentcss.summaryIcon}>
                  <FaShieldAlt />
                </div>
              </div>

              {/* DEPARTURE */}

              {renderLeg(
                departureBookingLeg,
                isRoundTrip ? "DEPARTURE JOURNEY" : "YOUR JOURNEY",
              )}

              {/* RETURN */}

              {isRoundTrip && renderLeg(returnBookingLeg, "RETURN JOURNEY")}

              {/* TOTAL */}

              <div className={Paymentcss.total}>
                <div className={Paymentcss.totalLabel}>
                  <span>Total Amount</span>

                  {isRoundTrip && <small>Both journeys</small>}
                </div>

                <strong>Rs. {Number(displayTotal).toLocaleString()}</strong>
              </div>

              {/* CONFIRM */}

              <button
                type="button"
                className={Paymentcss.confirmButton}
                onClick={handlePayment}
                disabled={processing}
              >
                <span>
                  {processing ? "Processing Booking..." : "Confirm & Pay"}
                </span>

                {!processing && <FaArrowRight />}
              </button>

              <p className={Paymentcss.terms}>
                By confirming this booking, you agree to the booking terms and
                conditions.
              </p>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
