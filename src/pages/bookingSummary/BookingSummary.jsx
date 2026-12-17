import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  FaArrowLeft,
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaChair,
  FaClock,
  FaMapMarkerAlt,
  FaUser,
  FaPhone,
  FaEnvelope,
} from "react-icons/fa";

import BookingSummarycss from "./bookingSummary.module.css";

export default function BookingSummary() {
  const location = useLocation();
  const navigate = useNavigate();

  const bookingState = location.state || {};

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

    // Legacy / one-way pickup information
    pickupStopId,
    pickupPoint,
    pickupAddress,
    pickupTime,

    // Legacy / one-way drop-off information
    dropoffStopId,
    dropoffPoint,
    dropoffAddress,
    dropoffTime,

    // New round-trip architecture
    departureLeg,
    returnLeg,
  } = bookingState;

  const isRoundTrip = tripType === "roundtrip" && departureLeg && returnLeg;

  /* ============================================================
     FORMAT DATE
  ============================================================ */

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

  /* ============================================================
     FORMAT TIME
  ============================================================ */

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

  /* ============================================================
     PASSENGER HELPERS
  ============================================================ */

  const getFullName = () => {
    if (passenger?.fullName) {
      return passenger.fullName;
    }

    if (passenger?.full_name) {
      return passenger.full_name;
    }

    if (passenger?.name) {
      return passenger.name;
    }

    const firstName = passenger?.firstName || passenger?.first_name || "";

    const lastName = passenger?.lastName || passenger?.last_name || "";

    return `${firstName} ${lastName}`.trim();
  };

  const getMobile = () => {
    return (
      passenger?.mobile ||
      passenger?.phone ||
      passenger?.phoneNumber ||
      passenger?.phone_number ||
      passenger?.mobileNumber ||
      passenger?.mobile_number ||
      ""
    );
  };

  const getEmail = () => {
    return passenger?.email || "";
  };

  /* ============================================================
     ONE-WAY DISPLAY DATA
  ============================================================ */

  const oneWayDepartureTime =
    departureTime || bus?.departureTime || bus?.departure || "";

  const oneWayArrivalTime =
    arrivalTime || bus?.arrivalTime || bus?.arrival || "";

  /* ============================================================
     ROUND-TRIP FARE CALCULATION
     
     IMPORTANT:
     departureLeg.fare and returnLeg.fare are
     per-seat schedule fares.
  ============================================================ */

  const departureFare = isRoundTrip
    ? Number(departureLeg.fare || 0) * (departureLeg.selectedSeats?.length || 0)
    : Number(totalFare || 0);

  const returnFare = isRoundTrip
    ? Number(returnLeg.fare || 0) * (returnLeg.selectedSeats?.length || 0)
    : 0;

  const calculatedTotalFare = isRoundTrip
    ? departureFare + returnFare
    : Number(totalFare || 0);

  /* ============================================================
     ROUND-TRIP LEG DISPLAY HELPERS
  ============================================================ */

  const departureBus = isRoundTrip ? departureLeg.bus : bus;

  const returnBus = isRoundTrip ? returnLeg.bus : null;

  const departureFrom = isRoundTrip ? departureLeg.from : from || bus?.from;

  const departureTo = isRoundTrip ? departureLeg.to : to || bus?.to;

  const departureTravelDate = isRoundTrip
    ? departureLeg.travelDate
    : departureDate;

  const departureSeats = isRoundTrip
    ? departureLeg.selectedSeats || []
    : selectedSeats || [];

  const departureDepartureTime = isRoundTrip
    ? departureLeg.departureTime
    : oneWayDepartureTime;

  const departureArrivalTime = isRoundTrip
    ? departureLeg.arrivalTime
    : oneWayArrivalTime;

  const departurePickupPoint = isRoundTrip
    ? departureLeg.pickupPoint
    : pickupPoint;

  const departurePickupAddress = isRoundTrip
    ? departureLeg.pickupAddress
    : pickupAddress;

  const departurePickupTime = isRoundTrip
    ? departureLeg.pickupTime
    : pickupTime;

  const departureDropoffPoint = isRoundTrip
    ? departureLeg.dropoffPoint
    : dropoffPoint;

  const departureDropoffAddress = isRoundTrip
    ? departureLeg.dropoffAddress
    : dropoffAddress;

  const departureDropoffTime = isRoundTrip
    ? departureLeg.dropoffTime
    : dropoffTime;

  /* ============================================================
     RETURN LEG DATA
  ============================================================ */

  const returnFrom = isRoundTrip ? returnLeg.from : "";

  const returnTo = isRoundTrip ? returnLeg.to : "";

  const returnTravelDate = isRoundTrip ? returnLeg.travelDate : returnDate;

  const returnDepartureTime = isRoundTrip ? returnLeg.departureTime : "";

  const returnArrivalTime = isRoundTrip ? returnLeg.arrivalTime : "";

  const returnSeats = isRoundTrip ? returnLeg.selectedSeats || [] : [];

  const returnPickupPoint = isRoundTrip ? returnLeg.pickupPoint : "";

  const returnPickupAddress = isRoundTrip ? returnLeg.pickupAddress : "";

  const returnPickupTime = isRoundTrip ? returnLeg.pickupTime : "";

  const returnDropoffPoint = isRoundTrip ? returnLeg.dropoffPoint : "";

  const returnDropoffAddress = isRoundTrip ? returnLeg.dropoffAddress : "";

  const returnDropoffTime = isRoundTrip ? returnLeg.dropoffTime : "";

  /* ============================================================
     CONTINUE TO PAYMENT
     
     IMPORTANT:
     Preserve the COMPLETE booking state.
     
     This is critical for round-trip because Payment
     needs BOTH departureLeg and returnLeg.
  ============================================================ */

  const handleContinue = () => {
    navigate("/payment", {
      state: {
        ...bookingState,

        // Keep explicit passenger information
        passenger,

        // Keep trip type
        tripType,

        // Keep round-trip legs
        departureLeg: isRoundTrip
          ? {
              ...departureLeg,
            }
          : undefined,

        returnLeg: isRoundTrip
          ? {
              ...returnLeg,
            }
          : undefined,

        // Keep calculated total
        totalFare: calculatedTotalFare,
      },
    });
  };

  /* ============================================================
     BACK TO PASSENGER DETAILS
     
     Preserve COMPLETE booking state here too.
     This is important when user edits round-trip information.
  ============================================================ */

  const handleBack = () => {
    navigate("/passenger-details", {
      state: {
        ...bookingState,

        passenger,

        tripType,

        departureLeg: isRoundTrip
          ? {
              ...departureLeg,
            }
          : undefined,

        returnLeg: isRoundTrip
          ? {
              ...returnLeg,
            }
          : undefined,

        totalFare: calculatedTotalFare,
      },
    });
  };

  /* ============================================================
     VALIDATE BOOKING DATA
  ============================================================ */

  const hasValidOneWayBooking =
    !isRoundTrip &&
    bus &&
    scheduleId &&
    departureDate &&
    selectedSeats?.length &&
    passenger;

  const hasValidRoundTripBooking =
    isRoundTrip &&
    departureLeg?.bus &&
    departureLeg?.scheduleId &&
    departureLeg?.travelDate &&
    departureLeg?.selectedSeats?.length &&
    returnLeg?.bus &&
    returnLeg?.scheduleId &&
    returnLeg?.travelDate &&
    returnLeg?.selectedSeats?.length &&
    passenger;

  /* ============================================================
     MISSING BOOKING DATA
  ============================================================ */

  if (!hasValidOneWayBooking && !hasValidRoundTripBooking) {
    return (
      <main className={BookingSummarycss.page}>
        <div className={BookingSummarycss.emptyPage}>
          <h2>Booking information not found</h2>

          <p>
            Please return to the bus selection page and start the booking
            process again.
          </p>

          <button type="button" onClick={() => navigate("/find-buses")}>
            Find Buses
            <FaArrowRight />
          </button>
        </div>
      </main>
    );
  }

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <main className={BookingSummarycss.page}>
      {/* ========================================================
          HEADER
      ======================================================== */}

      <header className={BookingSummarycss.headerSection}>
        <div className={BookingSummarycss.container}>
          <button
            type="button"
            className={BookingSummarycss.backButton}
            onClick={handleBack}
          >
            <FaArrowLeft />
            Back to Passenger Details
          </button>

          <div className={BookingSummarycss.heading}>
            <span>BUSROUTE · BOOKING</span>

            <h1>Booking Summary</h1>

            <p>
              Review your trip and passenger information before continuing to
              payment.
            </p>
          </div>
        </div>
      </header>

      {/* ========================================================
          MAIN
      ======================================================== */}

      <section className={BookingSummarycss.summarySection}>
        <div className={BookingSummarycss.container}>
          <div className={BookingSummarycss.layout}>
            {/* ==================================================
                LEFT COLUMN
            ================================================== */}

            <div className={BookingSummarycss.leftColumn}>
              {/* ==================================================
                  DEPARTURE TRIP DETAILS
              ================================================== */}

              <div className={BookingSummarycss.card}>
                <div className={BookingSummarycss.cardHeader}>
                  <div>
                    <span>
                      {isRoundTrip ? "DEPARTURE JOURNEY" : "TRIP DETAILS"}
                    </span>

                    <h2>Your Journey</h2>
                  </div>

                  <div className={BookingSummarycss.busIcon}>
                    <FaBus />
                  </div>
                </div>

                {/* ==============================================
                    OPERATOR
                ============================================== */}

                <div className={BookingSummarycss.operator}>
                  <div>
                    <strong>
                      {departureBus?.operator ||
                        departureBus?.operator_name ||
                        "Bus Operator"}
                    </strong>

                    <span>
                      {departureBus?.type || departureBus?.bus_type || "Bus"}

                      {(departureBus?.busNumber || departureBus?.bus_number) &&
                        ` · ${
                          departureBus.busNumber || departureBus.bus_number
                        }`}
                    </span>
                  </div>

                  {departureBus?.rating && (
                    <span className={BookingSummarycss.rating}>
                      ★ {departureBus.rating}
                    </span>
                  )}
                </div>

                {/* ==============================================
                    ROUTE
                ============================================== */}

                <div className={BookingSummarycss.route}>
                  <div className={BookingSummarycss.location}>
                    <FaMapMarkerAlt />

                    <div>
                      <span>From</span>

                      <strong>{departureFrom || "Not available"}</strong>
                    </div>
                  </div>

                  <div className={BookingSummarycss.routeLine}>
                    <span></span>
                    <FaArrowRight />
                    <span></span>
                  </div>

                  <div className={BookingSummarycss.location}>
                    <FaMapMarkerAlt />

                    <div>
                      <span>To</span>

                      <strong>{departureTo || "Not available"}</strong>
                    </div>
                  </div>
                </div>

                {/* ==============================================
                    DEPARTURE DETAILS GRID
                ============================================== */}

                <div className={BookingSummarycss.detailsGrid}>
                  {/* DATE */}

                  <div className={BookingSummarycss.detailItem}>
                    <FaCalendarAlt />

                    <div>
                      <span>Departure Date</span>

                      <strong>{formatDate(departureTravelDate)}</strong>
                    </div>
                  </div>

                  {/* DEPARTURE TIME */}

                  <div className={BookingSummarycss.detailItem}>
                    <FaClock />

                    <div>
                      <span>Departure Time</span>

                      <strong>{formatTime(departureDepartureTime)}</strong>
                    </div>
                  </div>

                  {/* ARRIVAL TIME */}

                  <div className={BookingSummarycss.detailItem}>
                    <FaClock />

                    <div>
                      <span>Arrival Time</span>

                      <strong>{formatTime(departureArrivalTime)}</strong>
                    </div>
                  </div>

                  {/* SEATS */}

                  <div className={BookingSummarycss.detailItem}>
                    <FaChair />

                    <div>
                      <span>Selected Seats</span>

                      <strong>
                        {[...departureSeats]
                          .sort((a, b) => Number(a) - Number(b))
                          .join(", ")}
                      </strong>
                    </div>
                  </div>

                  {/* PICKUP */}

                  {departurePickupPoint && (
                    <div className={BookingSummarycss.detailItem}>
                      <FaMapMarkerAlt />

                      <div>
                        <span>Pickup Point</span>

                        <strong>{departurePickupPoint}</strong>

                        {departurePickupTime && (
                          <small>
                            Pickup time: {formatTime(departurePickupTime)}
                          </small>
                        )}

                        {departurePickupAddress && (
                          <small>{departurePickupAddress}</small>
                        )}
                      </div>
                    </div>
                  )}

                  {/* DROP-OFF */}

                  {departureDropoffPoint && (
                    <div className={BookingSummarycss.detailItem}>
                      <FaMapMarkerAlt />

                      <div>
                        <span>Drop-off Point</span>

                        <strong>{departureDropoffPoint}</strong>

                        {departureDropoffTime && (
                          <small>
                            Drop-off time: {formatTime(departureDropoffTime)}
                          </small>
                        )}

                        {departureDropoffAddress && (
                          <small>{departureDropoffAddress}</small>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ==================================================
                  RETURN JOURNEY
                  
                  Only rendered for round-trip.
              ================================================== */}

              {isRoundTrip && (
                <div className={BookingSummarycss.card}>
                  <div className={BookingSummarycss.cardHeader}>
                    <div>
                      <span>RETURN JOURNEY</span>

                      <h2>Return Trip</h2>
                    </div>

                    <div className={BookingSummarycss.busIcon}>
                      <FaBus />
                    </div>
                  </div>

                  {/* ==========================================
                      RETURN OPERATOR
                  ========================================== */}

                  <div className={BookingSummarycss.operator}>
                    <div>
                      <strong>
                        {returnBus?.operator ||
                          returnBus?.operator_name ||
                          "Bus Operator"}
                      </strong>

                      <span>
                        {returnBus?.type || returnBus?.bus_type || "Bus"}

                        {(returnBus?.busNumber || returnBus?.bus_number) &&
                          ` · ${returnBus.busNumber || returnBus.bus_number}`}
                      </span>
                    </div>

                    {returnBus?.rating && (
                      <span className={BookingSummarycss.rating}>
                        ★ {returnBus.rating}
                      </span>
                    )}
                  </div>

                  {/* ==========================================
                      RETURN ROUTE
                  ========================================== */}

                  <div className={BookingSummarycss.route}>
                    <div className={BookingSummarycss.location}>
                      <FaMapMarkerAlt />

                      <div>
                        <span>From</span>

                        <strong>{returnFrom || "Not available"}</strong>
                      </div>
                    </div>

                    <div className={BookingSummarycss.routeLine}>
                      <span></span>
                      <FaArrowRight />
                      <span></span>
                    </div>

                    <div className={BookingSummarycss.location}>
                      <FaMapMarkerAlt />

                      <div>
                        <span>To</span>

                        <strong>{returnTo || "Not available"}</strong>
                      </div>
                    </div>
                  </div>

                  {/* ==========================================
                      RETURN DETAILS
                  ========================================== */}

                  <div className={BookingSummarycss.detailsGrid}>
                    {/* DATE */}

                    <div className={BookingSummarycss.detailItem}>
                      <FaCalendarAlt />

                      <div>
                        <span>Return Date</span>

                        <strong>{formatDate(returnTravelDate)}</strong>
                      </div>
                    </div>

                    {/* DEPARTURE */}

                    <div className={BookingSummarycss.detailItem}>
                      <FaClock />

                      <div>
                        <span>Departure Time</span>

                        <strong>{formatTime(returnDepartureTime)}</strong>
                      </div>
                    </div>

                    {/* ARRIVAL */}

                    <div className={BookingSummarycss.detailItem}>
                      <FaClock />

                      <div>
                        <span>Arrival Time</span>

                        <strong>{formatTime(returnArrivalTime)}</strong>
                      </div>
                    </div>

                    {/* SEATS */}

                    <div className={BookingSummarycss.detailItem}>
                      <FaChair />

                      <div>
                        <span>Selected Seats</span>

                        <strong>
                          {[...returnSeats]
                            .sort((a, b) => Number(a) - Number(b))
                            .join(", ")}
                        </strong>
                      </div>
                    </div>

                    {/* PICKUP */}

                    {returnPickupPoint && (
                      <div className={BookingSummarycss.detailItem}>
                        <FaMapMarkerAlt />

                        <div>
                          <span>Pickup Point</span>

                          <strong>{returnPickupPoint}</strong>

                          {returnPickupTime && (
                            <small>
                              Pickup time: {formatTime(returnPickupTime)}
                            </small>
                          )}

                          {returnPickupAddress && (
                            <small>{returnPickupAddress}</small>
                          )}
                        </div>
                      </div>
                    )}

                    {/* DROP-OFF */}

                    {returnDropoffPoint && (
                      <div className={BookingSummarycss.detailItem}>
                        <FaMapMarkerAlt />

                        <div>
                          <span>Drop-off Point</span>

                          <strong>{returnDropoffPoint}</strong>

                          {returnDropoffTime && (
                            <small>
                              Drop-off time: {formatTime(returnDropoffTime)}
                            </small>
                          )}

                          {returnDropoffAddress && (
                            <small>{returnDropoffAddress}</small>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ==================================================
                  PASSENGER DETAILS
              ================================================== */}

              <div className={BookingSummarycss.card}>
                <div className={BookingSummarycss.cardHeader}>
                  <div>
                    <span>PASSENGER</span>

                    <h2>Passenger Details</h2>
                  </div>

                  <div className={BookingSummarycss.passengerIcon}>
                    <FaUser />
                  </div>
                </div>

                <div className={BookingSummarycss.passengerGrid}>
                  {/* NAME */}

                  <div className={BookingSummarycss.passengerItem}>
                    <FaUser />

                    <div>
                      <span>Full Name</span>

                      <strong>{getFullName() || "Not provided"}</strong>
                    </div>
                  </div>

                  {/* MOBILE */}

                  <div className={BookingSummarycss.passengerItem}>
                    <FaPhone />

                    <div>
                      <span>Mobile Number</span>

                      <strong>{getMobile() || "Not provided"}</strong>
                    </div>
                  </div>

                  {/* EMAIL */}

                  <div className={BookingSummarycss.passengerItem}>
                    <FaEnvelope />

                    <div>
                      <span>Email Address</span>

                      <strong>{getEmail() || "Not provided"}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ==================================================
                RIGHT FARE SUMMARY
            ================================================== */}

            <aside className={BookingSummarycss.summaryCard}>
              <div className={BookingSummarycss.summaryHeader}>
                <span>FARE SUMMARY</span>

                <h2>Payment Details</h2>
              </div>

              {/* ==================================================
                  ONE-WAY FARE SUMMARY
              ================================================== */}

              {!isRoundTrip && (
                <>
                  <div className={BookingSummarycss.summaryRow}>
                    <span>Bus</span>

                    <strong>
                      {bus?.operator || bus?.operator_name || "Bus Operator"}
                    </strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Route</span>

                    <strong>
                      {from} → {to}
                    </strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Travel Date</span>

                    <strong>{formatDate(departureDate)}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Departure</span>

                    <strong>{formatTime(oneWayDepartureTime)}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Arrival</span>

                    <strong>{formatTime(oneWayArrivalTime)}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Seats</span>

                    <strong>
                      {[...selectedSeats]
                        .sort((a, b) => Number(a) - Number(b))
                        .join(", ")}
                    </strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Number of Seats</span>

                    <strong>{selectedSeats.length}</strong>
                  </div>

                  {pickupPoint && (
                    <div className={BookingSummarycss.summaryRow}>
                      <span>Pickup</span>

                      <strong>
                        {pickupPoint}

                        {pickupTime && <small>{formatTime(pickupTime)}</small>}
                      </strong>
                    </div>
                  )}

                  {dropoffPoint && (
                    <div className={BookingSummarycss.summaryRow}>
                      <span>Drop-off</span>

                      <strong>{dropoffPoint}</strong>
                    </div>
                  )}
                </>
              )}

              {/* ==================================================
                  ROUND-TRIP FARE SUMMARY
              ================================================== */}

              {isRoundTrip && (
                <>
                  <div className={BookingSummarycss.summaryRow}>
                    <span>Departure</span>

                    <strong>
                      {departureFrom}
                      {" → "}
                      {departureTo}
                    </strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Departure Date</span>

                    <strong>{formatDate(departureTravelDate)}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Departure Seats</span>

                    <strong>{departureSeats.length}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Departure Fare</span>

                    <strong>Rs. {departureFare.toLocaleString()}</strong>
                  </div>

                  <div className={BookingSummarycss.divider} />

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Return</span>

                    <strong>
                      {returnFrom}
                      {" → "}
                      {returnTo}
                    </strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Return Date</span>

                    <strong>{formatDate(returnTravelDate)}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Return Seats</span>

                    <strong>{returnSeats.length}</strong>
                  </div>

                  <div className={BookingSummarycss.summaryRow}>
                    <span>Return Fare</span>

                    <strong>Rs. {returnFare.toLocaleString()}</strong>
                  </div>
                </>
              )}

              {/* ==================================================
                  TOTAL
              ================================================== */}

              <div className={BookingSummarycss.divider} />

              <div className={BookingSummarycss.totalRow}>
                <span>Total Amount</span>

                <strong>Rs. {calculatedTotalFare.toLocaleString()}</strong>
              </div>

              {/* ==================================================
                  CONTINUE TO PAYMENT
              ================================================== */}

              <button
                type="button"
                className={BookingSummarycss.confirmButton}
                onClick={handleContinue}
              >
                Continue to Payment
                <FaArrowRight />
              </button>

              <p className={BookingSummarycss.secureText}>
                Your booking information will be securely processed.
              </p>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
