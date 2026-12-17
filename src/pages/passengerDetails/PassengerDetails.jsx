import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  FaArrowLeft,
  FaArrowRight,
  FaUser,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaClock,
} from "react-icons/fa";

import PassengerDetailscss from "./PassengerDetails.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

export default function PassengerDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const bookingState = location.state || {};

  const {
    bus,
    scheduleId,
    from,
    to,
    departureDate,
    returnDate,
    tripType,
    departureTime,
    arrivalTime,
    selectedSeats,
    totalFare,
    departureLeg,
    returnLeg,
  } = bookingState;

  const isRoundTrip = tripType === "roundtrip" && departureLeg && returnLeg;

  // ============================================================
  // PASSENGER INFORMATION
  // ============================================================

  const [fullName, setFullName] = useState(bookingState.passenger?.name || "");

  const [mobile, setMobile] = useState(bookingState.passenger?.mobile || "");

  const [email, setEmail] = useState(bookingState.passenger?.email || "");

  // ============================================================
  // DEPARTURE STOPS
  // ============================================================

  const [departurePickupPoints, setDeparturePickupPoints] = useState([]);
  const [departureDropoffPoints, setDepartureDropoffPoints] = useState([]);

  const [departurePickupStopId, setDeparturePickupStopId] = useState(
    departureLeg?.pickupStopId || bookingState.pickupStopId || "",
  );

  const [departureDropoffStopId, setDepartureDropoffStopId] = useState(
    departureLeg?.dropoffStopId || bookingState.dropoffStopId || "",
  );

  // ============================================================
  // RETURN STOPS
  // ============================================================

  const [returnPickupPoints, setReturnPickupPoints] = useState([]);
  const [returnDropoffPoints, setReturnDropoffPoints] = useState([]);

  const [returnPickupStopId, setReturnPickupStopId] = useState(
    returnLeg?.pickupStopId || "",
  );

  const [returnDropoffStopId, setReturnDropoffStopId] = useState(
    returnLeg?.dropoffStopId || "",
  );

  // ============================================================
  // LOADING / ERRORS
  // ============================================================

  const [loadingStops, setLoadingStops] = useState(true);
  const [stopError, setStopError] = useState("");
  const [errors, setErrors] = useState({});

  // ============================================================
  // FETCH SCHEDULE STOPS
  // ============================================================

  const fetchScheduleStops = async (currentScheduleId) => {
    if (!currentScheduleId) {
      return {
        pickupPoints: [],
        dropoffPoints: [],
      };
    }

    const response = await fetch(
      `http://localhost:5000/api/schedule-stops/${currentScheduleId}`,
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to load pickup and drop-off points.",
      );
    }

    return {
      pickupPoints: Array.isArray(data.pickupPoints) ? data.pickupPoints : [],

      dropoffPoints: Array.isArray(data.dropoffPoints)
        ? data.dropoffPoints
        : [],
    };
  };

  // ============================================================
  // LOAD STOPS
  // ============================================================

  useEffect(() => {
    const loadStops = async () => {
      try {
        setLoadingStops(true);
        setStopError("");

        // ------------------------------
        // ROUND TRIP
        // ------------------------------

        if (isRoundTrip) {
          const [departureStops, returnStops] = await Promise.all([
            fetchScheduleStops(departureLeg.scheduleId),
            fetchScheduleStops(returnLeg.scheduleId),
          ]);

          setDeparturePickupPoints(departureStops.pickupPoints);
          setDepartureDropoffPoints(departureStops.dropoffPoints);

          setReturnPickupPoints(returnStops.pickupPoints);
          setReturnDropoffPoints(returnStops.dropoffPoints);

          return;
        }

        // ------------------------------
        // ONE WAY
        // ------------------------------

        if (!scheduleId) {
          setDeparturePickupPoints([]);
          setDepartureDropoffPoints([]);
          return;
        }

        const stops = await fetchScheduleStops(scheduleId);

        setDeparturePickupPoints(stops.pickupPoints);
        setDepartureDropoffPoints(stops.dropoffPoints);
      } catch (error) {
        console.error("Schedule stops error:", error);

        setStopError(
          error.message || "Unable to load pickup and drop-off points.",
        );
      } finally {
        setLoadingStops(false);
      }
    };

    loadStops();
  }, [
    scheduleId,
    isRoundTrip,
    departureLeg?.scheduleId,
    returnLeg?.scheduleId,
  ]);

  // ============================================================
  // FORMAT TIME
  // ============================================================

  const formatTime = (time) => {
    if (!time) {
      return "";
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
      hour12: true,
    });
  };

  // ============================================================
  // SELECTED DEPARTURE STOPS
  // ============================================================

  const selectedDeparturePickup =
    departurePickupPoints.find(
      (point) => String(point.stop_id) === String(departurePickupStopId),
    ) || null;

  const selectedDepartureDropoff =
    departureDropoffPoints.find(
      (point) => String(point.stop_id) === String(departureDropoffStopId),
    ) || null;

  // ============================================================
  // SELECTED RETURN STOPS
  // ============================================================

  const selectedReturnPickup =
    returnPickupPoints.find(
      (point) => String(point.stop_id) === String(returnPickupStopId),
    ) || null;

  const selectedReturnDropoff =
    returnDropoffPoints.find(
      (point) => String(point.stop_id) === String(returnDropoffStopId),
    ) || null;

  // ============================================================
  // VALIDATION
  // ============================================================

  const validateForm = () => {
    const newErrors = {};

    // ------------------------------
    // FULL NAME
    // ------------------------------

    if (!fullName.trim()) {
      newErrors.fullName = "Please enter your full name.";
    } else if (!/^[A-Za-z\s]+$/.test(fullName.trim())) {
      newErrors.fullName = "Name can contain letters and spaces only.";
    }

    // ------------------------------
    // MOBILE
    // ------------------------------

    if (!mobile.trim()) {
      newErrors.mobile = "Please enter your mobile number.";
    } else if (!/^(?:\+977[-\s]?)?(?:98|97|96)\d{8}$/.test(mobile.trim())) {
      newErrors.mobile = "Please enter a valid Nepal mobile number.";
    }

    // ------------------------------
    // EMAIL
    // ------------------------------

    if (!email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    // ------------------------------
    // DEPARTURE PICKUP
    // ------------------------------

    if (!departurePickupStopId) {
      newErrors.departurePickupStopId =
        "Please select your departure pickup point.";
    }

    // ------------------------------
    // DEPARTURE DROPOFF
    // ------------------------------

    if (!departureDropoffStopId) {
      newErrors.departureDropoffStopId =
        "Please select your departure drop-off point.";
    }

    // ------------------------------
    // RETURN
    // ------------------------------

    if (isRoundTrip) {
      if (!returnPickupStopId) {
        newErrors.returnPickupStopId =
          "Please select your return pickup point.";
      }

      if (!returnDropoffStopId) {
        newErrors.returnDropoffStopId =
          "Please select your return drop-off point.";
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ============================================================
  // BUILD DEPARTURE LEG
  // ============================================================

  const buildDepartureLeg = () => {
    if (!isRoundTrip) {
      return {
        ...(bookingState.departureLeg || {}),

        pickupStopId: departurePickupStopId,

        pickupPoint: selectedDeparturePickup?.stop_name || "",

        pickupAddress: selectedDeparturePickup?.address || "",

        pickupTime: selectedDeparturePickup?.stop_time || "",

        dropoffStopId: departureDropoffStopId,

        dropoffPoint: selectedDepartureDropoff?.stop_name || "",

        dropoffAddress: selectedDepartureDropoff?.address || "",

        dropoffTime: selectedDepartureDropoff?.stop_time || "",
      };
    }

    return {
      ...departureLeg,

      pickupStopId: departurePickupStopId,

      pickupPoint:
        selectedDeparturePickup?.stop_name || departureLeg.pickupPoint || "",

      pickupAddress:
        selectedDeparturePickup?.address || departureLeg.pickupAddress || "",

      pickupTime:
        selectedDeparturePickup?.stop_time || departureLeg.pickupTime || "",

      dropoffStopId: departureDropoffStopId,

      dropoffPoint:
        selectedDepartureDropoff?.stop_name || departureLeg.dropoffPoint || "",

      dropoffAddress:
        selectedDepartureDropoff?.address || departureLeg.dropoffAddress || "",

      dropoffTime:
        selectedDepartureDropoff?.stop_time || departureLeg.dropoffTime || "",
    };
  };

  // ============================================================
  // BUILD RETURN LEG
  // ============================================================

  const buildReturnLeg = () => {
    if (!isRoundTrip) {
      return null;
    }

    return {
      ...returnLeg,

      pickupStopId: returnPickupStopId,

      pickupPoint:
        selectedReturnPickup?.stop_name || returnLeg.pickupPoint || "",

      pickupAddress:
        selectedReturnPickup?.address || returnLeg.pickupAddress || "",

      pickupTime: selectedReturnPickup?.stop_time || returnLeg.pickupTime || "",

      dropoffStopId: returnDropoffStopId,

      dropoffPoint:
        selectedReturnDropoff?.stop_name || returnLeg.dropoffPoint || "",

      dropoffAddress:
        selectedReturnDropoff?.address || returnLeg.dropoffAddress || "",

      dropoffTime:
        selectedReturnDropoff?.stop_time || returnLeg.dropoffTime || "",
    };
  };

  // ============================================================
  // CONTINUE
  // ============================================================

  const handleContinue = (e) => {
    e.preventDefault();

    // Always validate first.
    const isValid = validateForm();

    if (!isValid) {
      return;
    }

    const departureLegData = buildDepartureLeg();
    const returnLegData = buildReturnLeg();

    // ==========================================================
    // COMMON BOOKING STATE
    // ==========================================================

    const nextBookingState = {
      ...bookingState,

      passenger: {
        name: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
      },

      departureLeg: departureLegData,
    };

    // ==========================================================
    // ROUND TRIP
    // ==========================================================

    if (isRoundTrip) {
      nextBookingState.returnLeg = returnLegData;
    } else {
      // Keep legacy one-way fields for compatibility.
      nextBookingState.pickupStopId = departureLegData.pickupStopId;

      nextBookingState.pickupPoint = departureLegData.pickupPoint;

      nextBookingState.pickupAddress = departureLegData.pickupAddress;

      nextBookingState.pickupTime = departureLegData.pickupTime;

      nextBookingState.dropoffStopId = departureLegData.dropoffStopId;

      nextBookingState.dropoffPoint = departureLegData.dropoffPoint;

      nextBookingState.dropoffAddress = departureLegData.dropoffAddress;

      nextBookingState.dropoffTime = departureLegData.dropoffTime;
    }

    // ==========================================================
    // LOGIN
    // ==========================================================

    if (!isLoggedIn) {
      navigate("/login", {
        state: {
          from: "/passenger-details",
          bookingState: nextBookingState,
        },
      });

      return;
    }

    // ==========================================================
    // BOOKING SUMMARY
    // ==========================================================

    navigate("/booking-summary", {
      state: nextBookingState,
    });
  };

  // ============================================================
  // BACK
  // ============================================================

  const handleBack = () => {
    navigate(-1);
  };

  // ============================================================
  // VALIDATE BOOKING DATA
  // ============================================================

  const hasValidRoundTripData =
    isRoundTrip &&
    departureLeg?.scheduleId &&
    returnLeg?.scheduleId &&
    departureLeg?.travelDate &&
    returnLeg?.travelDate &&
    Array.isArray(departureLeg?.selectedSeats) &&
    departureLeg.selectedSeats.length > 0 &&
    Array.isArray(returnLeg?.selectedSeats) &&
    returnLeg.selectedSeats.length > 0;

  const hasValidOneWayData =
    !isRoundTrip &&
    bus &&
    scheduleId &&
    departureDate &&
    Array.isArray(selectedSeats) &&
    selectedSeats.length > 0;

  if (!hasValidOneWayData && !hasValidRoundTripData) {
    return (
      <div className={PassengerDetailscss.emptyPage}>
        <h2>Booking information is missing</h2>

        <p>Please return to the bus search page and start the booking again.</p>

        <button type="button" onClick={() => navigate("/find-buses")}>
          <FaArrowLeft />
          Find Buses
        </button>
      </div>
    );
  }

  // ============================================================
  // DISPLAY DATA
  // ============================================================

  const displayBus = isRoundTrip ? departureLeg.bus : bus;

  const displayFrom = isRoundTrip ? departureLeg.from : from || bus.from;

  const displayTo = isRoundTrip ? departureLeg.to : to || bus.to;

  const displayDepartureDate = isRoundTrip
    ? departureLeg.travelDate
    : departureDate;

  const displayDepartureTime = isRoundTrip
    ? departureLeg.departureTime
    : departureTime || bus.departureTime || bus.departure || "";

  const displayArrivalTime = isRoundTrip
    ? departureLeg.arrivalTime
    : arrivalTime || bus.arrivalTime || bus.arrival || "";

  const displayDepartureSeats = isRoundTrip
    ? departureLeg.selectedSeats || []
    : selectedSeats || [];

  const departureFare = isRoundTrip
    ? Number(departureLeg.fare || 0) * departureLeg.selectedSeats.length
    : Number(totalFare || 0);

  const returnFare = isRoundTrip
    ? Number(returnLeg.fare || 0) * returnLeg.selectedSeats.length
    : 0;

  const displayTotalFare = isRoundTrip
    ? departureFare + returnFare
    : departureFare;

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className={PassengerDetailscss.page}>
      {/* ========================================================
          HEADER
      ======================================================== */}

      <section className={PassengerDetailscss.headerSection}>
        <div className={PassengerDetailscss.container}>
          <button
            type="button"
            className={PassengerDetailscss.backButton}
            onClick={handleBack}
          >
            <FaArrowLeft />
            Back to seats
          </button>

          <div className={PassengerDetailscss.heading}>
            <span>BUSROUTE · BOOKING</span>

            <h1>Passenger Details</h1>

            <p>
              Enter your passenger information and choose your pickup and
              drop-off points.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================
          MAIN
      ======================================================== */}

      <section className={PassengerDetailscss.bookingSection}>
        <div className={PassengerDetailscss.container}>
          <div className={PassengerDetailscss.layout}>
            {/* ==================================================
                LEFT FORM
            ================================================== */}

            <div className={PassengerDetailscss.formCard}>
              <div className={PassengerDetailscss.cardHeader}>
                <div className={PassengerDetailscss.headerIcon}>
                  <FaUser />
                </div>

                <div>
                  <span>PASSENGER INFORMATION</span>
                  <h2>Who is travelling?</h2>
                </div>
              </div>

              <form onSubmit={handleContinue}>
                {/* ==================================================
                    FULL NAME
                ================================================== */}

                <div className={PassengerDetailscss.inputGroup}>
                  <label htmlFor="fullName">Full Name</label>

                  <div className={PassengerDetailscss.inputWrapper}>
                    <FaUser />

                    <input
                      id="fullName"
                      type="text"
                      placeholder="Enter passenger full name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);

                        setErrors((current) => ({
                          ...current,
                          fullName: "",
                        }));
                      }}
                    />
                  </div>

                  {errors.fullName && (
                    <p className={PassengerDetailscss.error}>
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* ==================================================
                    MOBILE
                ================================================== */}

                <div className={PassengerDetailscss.inputGroup}>
                  <label htmlFor="mobile">Mobile Number</label>

                  <div className={PassengerDetailscss.inputWrapper}>
                    <FaPhone />

                    <input
                      id="mobile"
                      type="tel"
                      placeholder="98XXXXXXXX"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value);

                        setErrors((current) => ({
                          ...current,
                          mobile: "",
                        }));
                      }}
                    />
                  </div>

                  {errors.mobile && (
                    <p className={PassengerDetailscss.error}>{errors.mobile}</p>
                  )}
                </div>

                {/* ==================================================
                    EMAIL
                ================================================== */}

                <div className={PassengerDetailscss.inputGroup}>
                  <label htmlFor="email">Email Address</label>

                  <div className={PassengerDetailscss.inputWrapper}>
                    <FaEnvelope />

                    <input
                      id="email"
                      type="email"
                      placeholder="Enter passenger email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);

                        setErrors((current) => ({
                          ...current,
                          email: "",
                        }));
                      }}
                    />
                  </div>

                  {errors.email && (
                    <p className={PassengerDetailscss.error}>{errors.email}</p>
                  )}
                </div>

                {/* ==================================================
                    TRAVEL POINTS
                ================================================== */}

                <div className={PassengerDetailscss.sectionDivider}>
                  <span>TRAVEL POINTS</span>
                </div>

                {/* ==================================================
                    STOP LOADING
                ================================================== */}

                {loadingStops && (
                  <div className={PassengerDetailscss.stopLoading}>
                    Loading pickup and drop-off points...
                  </div>
                )}

                {/* ==================================================
                    STOP ERROR
                ================================================== */}

                {stopError && (
                  <div className={PassengerDetailscss.stopError}>
                    {stopError}
                  </div>
                )}

                {/* ==================================================
                    STOP CONTENT
                ================================================== */}

                {!loadingStops && !stopError && (
                  <>
                    {/* ============================================
                        DEPARTURE
                    ============================================ */}

                    <div className={PassengerDetailscss.sectionDivider}>
                      <span>
                        {isRoundTrip ? "DEPARTURE JOURNEY" : "JOURNEY"}
                      </span>
                    </div>

                    {/* ============================================
                        DEPARTURE PICKUP
                    ============================================ */}

                    <div className={PassengerDetailscss.inputGroup}>
                      <label htmlFor="departurePickupStop">Pickup Point</label>

                      <div className={PassengerDetailscss.inputWrapper}>
                        <FaMapMarkerAlt />

                        <select
                          id="departurePickupStop"
                          value={departurePickupStopId}
                          onChange={(e) => {
                            setDeparturePickupStopId(e.target.value);

                            setErrors((current) => ({
                              ...current,
                              departurePickupStopId: "",
                            }));
                          }}
                        >
                          <option value="">Select pickup point</option>

                          {departurePickupPoints.map((point) => (
                            <option key={point.stop_id} value={point.stop_id}>
                              {point.stop_name}

                              {point.stop_time
                                ? ` — ${formatTime(point.stop_time)}`
                                : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedDeparturePickup && (
                        <div className={PassengerDetailscss.stopInfo}>
                          <FaClock />

                          <span>
                            Bus pickup time:{" "}
                            <strong>
                              {formatTime(selectedDeparturePickup.stop_time)}
                            </strong>
                          </span>
                        </div>
                      )}

                      {errors.departurePickupStopId && (
                        <p className={PassengerDetailscss.error}>
                          {errors.departurePickupStopId}
                        </p>
                      )}
                    </div>

                    {/* ============================================
                        DEPARTURE DROPOFF
                    ============================================ */}

                    <div className={PassengerDetailscss.inputGroup}>
                      <label htmlFor="departureDropoffStop">
                        Drop-off Point
                      </label>

                      <div className={PassengerDetailscss.inputWrapper}>
                        <FaMapMarkerAlt />

                        <select
                          id="departureDropoffStop"
                          value={departureDropoffStopId}
                          onChange={(e) => {
                            setDepartureDropoffStopId(e.target.value);

                            setErrors((current) => ({
                              ...current,
                              departureDropoffStopId: "",
                            }));
                          }}
                        >
                          <option value="">Select drop-off point</option>

                          {departureDropoffPoints.map((point) => (
                            <option key={point.stop_id} value={point.stop_id}>
                              {point.stop_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedDepartureDropoff?.address && (
                        <div className={PassengerDetailscss.stopInfo}>
                          <FaMapMarkerAlt />

                          <span>{selectedDepartureDropoff.address}</span>
                        </div>
                      )}

                      {errors.departureDropoffStopId && (
                        <p className={PassengerDetailscss.error}>
                          {errors.departureDropoffStopId}
                        </p>
                      )}
                    </div>

                    {/* ============================================
                        RETURN JOURNEY
                    ============================================ */}

                    {isRoundTrip && (
                      <>
                        <div className={PassengerDetailscss.sectionDivider}>
                          <span>RETURN JOURNEY</span>
                        </div>

                        {/* RETURN PICKUP */}

                        <div className={PassengerDetailscss.inputGroup}>
                          <label htmlFor="returnPickupStop">Pickup Point</label>

                          <div className={PassengerDetailscss.inputWrapper}>
                            <FaMapMarkerAlt />

                            <select
                              id="returnPickupStop"
                              value={returnPickupStopId}
                              onChange={(e) => {
                                setReturnPickupStopId(e.target.value);

                                setErrors((current) => ({
                                  ...current,
                                  returnPickupStopId: "",
                                }));
                              }}
                            >
                              <option value="">Select pickup point</option>

                              {returnPickupPoints.map((point) => (
                                <option
                                  key={point.stop_id}
                                  value={point.stop_id}
                                >
                                  {point.stop_name}

                                  {point.stop_time
                                    ? ` — ${formatTime(point.stop_time)}`
                                    : ""}
                                </option>
                              ))}
                            </select>
                          </div>

                          {selectedReturnPickup && (
                            <div className={PassengerDetailscss.stopInfo}>
                              <FaClock />

                              <span>
                                Bus pickup time:{" "}
                                <strong>
                                  {formatTime(selectedReturnPickup.stop_time)}
                                </strong>
                              </span>
                            </div>
                          )}

                          {errors.returnPickupStopId && (
                            <p className={PassengerDetailscss.error}>
                              {errors.returnPickupStopId}
                            </p>
                          )}
                        </div>

                        {/* RETURN DROPOFF */}

                        <div className={PassengerDetailscss.inputGroup}>
                          <label htmlFor="returnDropoffStop">
                            Drop-off Point
                          </label>

                          <div className={PassengerDetailscss.inputWrapper}>
                            <FaMapMarkerAlt />

                            <select
                              id="returnDropoffStop"
                              value={returnDropoffStopId}
                              onChange={(e) => {
                                setReturnDropoffStopId(e.target.value);

                                setErrors((current) => ({
                                  ...current,
                                  returnDropoffStopId: "",
                                }));
                              }}
                            >
                              <option value="">Select drop-off point</option>

                              {returnDropoffPoints.map((point) => (
                                <option
                                  key={point.stop_id}
                                  value={point.stop_id}
                                >
                                  {point.stop_name}
                                </option>
                              ))}
                            </select>
                          </div>

                          {selectedReturnDropoff?.address && (
                            <div className={PassengerDetailscss.stopInfo}>
                              <FaMapMarkerAlt />

                              <span>{selectedReturnDropoff.address}</span>
                            </div>
                          )}

                          {errors.returnDropoffStopId && (
                            <p className={PassengerDetailscss.error}>
                              {errors.returnDropoffStopId}
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* ==================================================
                    ACTIONS
                ================================================== */}

                <div className={PassengerDetailscss.actions}>
                  <button
                    type="button"
                    className={PassengerDetailscss.backAction}
                    onClick={handleBack}
                  >
                    <FaArrowLeft />
                    Back
                  </button>

                  <button
                    type="submit"
                    className={PassengerDetailscss.continueButton}
                    disabled={
                      loadingStops ||
                      !!stopError ||
                      departurePickupPoints.length === 0 ||
                      departureDropoffPoints.length === 0 ||
                      (isRoundTrip &&
                        (returnPickupPoints.length === 0 ||
                          returnDropoffPoints.length === 0))
                    }
                  >
                    Continue
                    <FaArrowRight />
                  </button>
                </div>
              </form>
            </div>

            {/* ==================================================
                RIGHT SUMMARY
            ================================================== */}

            <aside className={PassengerDetailscss.summary}>
              <div className={PassengerDetailscss.summaryHeader}>
                <span>BOOKING SUMMARY</span>
                <h2>Your Trip</h2>
              </div>

              {/* ==================================================
                  DEPARTURE SUMMARY
              ================================================== */}

              <div className={PassengerDetailscss.summaryRow}>
                <span>Bus</span>

                <strong>
                  {displayBus?.operator ||
                    displayBus?.operator_name ||
                    "BusRoute"}
                </strong>
              </div>

              <div className={PassengerDetailscss.summaryRow}>
                <span>Bus Type</span>

                <strong>
                  {displayBus?.type || displayBus?.bus_type || "Bus"}
                </strong>
              </div>

              <div className={PassengerDetailscss.summaryRow}>
                <span>Departure Journey</span>

                <strong>
                  {displayFrom}
                  {" → "}
                  {displayTo}
                </strong>
              </div>

              <div className={PassengerDetailscss.summaryRow}>
                <span>Travel Date</span>
                <strong>{displayDepartureDate}</strong>
              </div>

              <div className={PassengerDetailscss.summaryRow}>
                <span>Departure</span>

                <strong>{displayDepartureTime || "Not available"}</strong>
              </div>

              <div className={PassengerDetailscss.summaryRow}>
                <span>Arrival</span>

                <strong>{displayArrivalTime || "Not available"}</strong>
              </div>

              <div className={PassengerDetailscss.summaryRow}>
                <span>Selected Seats</span>

                <strong>
                  {[...displayDepartureSeats].sort((a, b) => a - b).join(", ")}
                </strong>
              </div>

              {selectedDeparturePickup && (
                <div className={PassengerDetailscss.summaryRow}>
                  <span>Pickup</span>

                  <strong>
                    {selectedDeparturePickup.stop_name}

                    <small>
                      {formatTime(selectedDeparturePickup.stop_time)}
                    </small>
                  </strong>
                </div>
              )}

              {selectedDepartureDropoff && (
                <div className={PassengerDetailscss.summaryRow}>
                  <span>Drop-off</span>

                  <strong>{selectedDepartureDropoff.stop_name}</strong>
                </div>
              )}

              {/* ==================================================
                  RETURN SUMMARY
              ================================================== */}

              {isRoundTrip && (
                <>
                  <div className={PassengerDetailscss.divider} />

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Return Bus</span>

                    <strong>
                      {returnLeg.bus?.operator ||
                        returnLeg.bus?.operator_name ||
                        "BusRoute"}
                    </strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Return Bus Type</span>

                    <strong>
                      {returnLeg.bus?.type || returnLeg.bus?.bus_type || "Bus"}
                    </strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Return Journey</span>

                    <strong>
                      {returnLeg.from}
                      {" → "}
                      {returnLeg.to}
                    </strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Return Date</span>

                    <strong>{returnLeg.travelDate}</strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Departure</span>

                    <strong>
                      {returnLeg.departureTime || "Not available"}
                    </strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Arrival</span>

                    <strong>{returnLeg.arrivalTime || "Not available"}</strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Selected Seats</span>

                    <strong>
                      {[...(returnLeg.selectedSeats || [])]
                        .sort((a, b) => a - b)
                        .join(", ")}
                    </strong>
                  </div>

                  {selectedReturnPickup && (
                    <div className={PassengerDetailscss.summaryRow}>
                      <span>Pickup</span>

                      <strong>
                        {selectedReturnPickup.stop_name}

                        <small>
                          {formatTime(selectedReturnPickup.stop_time)}
                        </small>
                      </strong>
                    </div>
                  )}

                  {selectedReturnDropoff && (
                    <div className={PassengerDetailscss.summaryRow}>
                      <span>Drop-off</span>

                      <strong>{selectedReturnDropoff.stop_name}</strong>
                    </div>
                  )}
                </>
              )}

              <div className={PassengerDetailscss.divider} />

              {/* ==================================================
                  FARE
              ================================================== */}

              {isRoundTrip && (
                <>
                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Departure Fare</span>

                    <strong>Rs. {departureFare.toLocaleString()}</strong>
                  </div>

                  <div className={PassengerDetailscss.summaryRow}>
                    <span>Return Fare</span>

                    <strong>Rs. {returnFare.toLocaleString()}</strong>
                  </div>
                </>
              )}

              <div className={PassengerDetailscss.fareRow}>
                <span>Total Fare</span>

                <strong>Rs. {displayTotalFare.toLocaleString()}</strong>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
