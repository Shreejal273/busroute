import React, { useEffect, useState } from "react";

import { useLocation, useNavigate } from "react-router-dom";

import {
  FaBus,
  FaArrowLeft,
  FaArrowRight,
  FaCalendarAlt,
  FaMapMarkerAlt,
} from "react-icons/fa";

import { GiSteeringWheel } from "react-icons/gi";

import { vehicleLayouts } from "../../data/vehicleLayouts";

import SeatSelectioncss from "./SeatSelection.module.css";

const API_URL = "http://localhost:5000";

export default function SeatSelection() {
  const location = useLocation();

  const navigate = useNavigate();

  /*
    ============================================================
    LOCATION STATE
    ============================================================
  */

  const {
    bus,

    scheduleId,

    /*
      Route
    */
    from,
    to,

    /*
      Dates
    */
    departureDate,
    returnDate,

    /*
      Trip
    */
    tripType,

    /*
      IMPORTANT FOR ROUND TRIP
    */
    legType,

    /*
      Completed departure leg.

      This exists only when we are selecting
      the RETURN leg.
    */
    departureLeg,

    /*
      Time
    */
    departureTime,
    arrivalTime,

    /*
      Pickup
    */
    pickupStopId,
    pickupPoint,
    pickupAddress,
    pickupTime,

    /*
      Drop-off
    */
    dropoffStopId,
    dropoffPoint,
    dropoffAddress,
    dropoffTime,
  } = location.state || {};

  /*
    ============================================================
    SEAT STATE
    ============================================================
  */

  const [selectedSeats, setSelectedSeats] = useState([]);

  const [occupiedSeats, setOccupiedSeats] = useState([]);

  const [loadingSeats, setLoadingSeats] = useState(true);

  const [seatError, setSeatError] = useState("");

  /*
    ============================================================
    VEHICLE TYPE
    ============================================================
  */

  const vehicleClass = String(
    bus?.vehicleClass || bus?.bus_type || bus?.type || "bus",
  ).toLowerCase();

  const layout = vehicleLayouts[vehicleClass] || vehicleLayouts.bus;

  const isHiace = vehicleClass === "hiace";

  /*
    ============================================================
    ROUND-TRIP STATE
    ============================================================
  */

  const isRoundTrip = tripType === "roundtrip";

  const isDepartureLeg = isRoundTrip && (!legType || legType === "departure");

  const isReturnLeg = isRoundTrip && legType === "return";

  /*
    ============================================================
    FETCH BOOKED SEATS
    ============================================================

    Availability is based on:

      schedule_id + travel_date

    For departure:

      scheduleId + departureDate

    For return:

      return scheduleId + returnDate

    IMPORTANT:

    During return seat selection, this component receives:

      departureDate = return travel date

    from FindBuses.

    Therefore using departureDate here is correct.
    ============================================================
  */

  useEffect(() => {
    const fetchBookedSeats = async () => {
      if (!scheduleId) {
        setLoadingSeats(false);

        setSeatError("Schedule information is missing.");

        return;
      }

      if (!departureDate) {
        setLoadingSeats(false);

        setSeatError("Travel date is missing.");

        return;
      }

      try {
        setLoadingSeats(true);

        setSeatError("");

        /*
          Clear previous selection whenever
          schedule/date changes.
        */
        setSelectedSeats([]);

        const response = await fetch(
          `${API_URL}/api/bookings/booked-seats/${scheduleId}?travelDate=${encodeURIComponent(
            departureDate,
          )}`,
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch booked seats.");
        }

        const bookedSeats = Array.isArray(data.bookedSeats)
          ? data.bookedSeats
              .map((seat) => Number(seat))
              .filter((seat) => Number.isFinite(seat))
          : [];

        setOccupiedSeats(bookedSeats);
      } catch (error) {
        console.error("Booked seats error:", error);

        setOccupiedSeats([]);

        setSeatError("Unable to load seat availability. Please try again.");
      } finally {
        setLoadingSeats(false);
      }
    };

    fetchBookedSeats();
  }, [scheduleId, departureDate]);

  /*
    ============================================================
    DATE
    ============================================================
  */

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    const [year, month, day] = String(date).split("-");

    const formattedDate = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
    );

    if (Number.isNaN(formattedDate.getTime())) {
      return String(date);
    }

    return formattedDate.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  /*
    ============================================================
    TIME
    ============================================================
  */

  const formatTime = (time) => {
    if (!time) {
      return "Not available";
    }

    const parts = String(time).split(":");

    if (parts.length < 2) {
      return String(time);
    }

    const hours = Number(parts[0]);

    const minutes = Number(parts[1]);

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

  /*
    ============================================================
    PRICE
    ============================================================
  */

  const rawFare = bus?.fare ?? bus?.price ?? 0;

  const seatPrice =
    typeof rawFare === "number"
      ? rawFare
      : Number(String(rawFare).replace(/[^0-9.]/g, ""));

  const safeSeatPrice = Number.isFinite(seatPrice) ? seatPrice : 0;

  const totalFare = selectedSeats.length * safeSeatPrice;

  /*
    ============================================================
    SELECT / UNSELECT SEAT
    ============================================================
  */

  const handleSeatClick = (seatNumber) => {
    const number = Number(seatNumber);

    if (!Number.isFinite(number) || number <= 0) {
      return;
    }

    /*
      Cannot select an occupied seat.
    */
    if (occupiedSeats.includes(number)) {
      return;
    }

    setSelectedSeats((previousSeats) => {
      if (previousSeats.includes(number)) {
        return previousSeats.filter((seat) => seat !== number);
      }

      return [...previousSeats, number];
    });
  };

  /*
    ============================================================
    SEAT CLASS
    ============================================================
  */

  const getSeatClass = (seatNumber) => {
    const number = Number(seatNumber);

    if (occupiedSeats.includes(number)) {
      return SeatSelectioncss.booked;
    }

    if (selectedSeats.includes(number)) {
      return SeatSelectioncss.selected;
    }

    return SeatSelectioncss.available;
  };

  /*
    ============================================================
    GENERIC SEAT
    ============================================================
  */

  const renderSeat = (seatNumber) => {
    const number = Number(seatNumber);

    if (!Number.isFinite(number) || number <= 0) {
      return null;
    }

    return (
      <button
        key={`seat-${number}`}
        type="button"
        className={`${SeatSelectioncss.seat} ${getSeatClass(number)}`}
        onClick={() => handleSeatClick(number)}
        disabled={occupiedSeats.includes(number)}
        aria-label={`Seat ${number}`}
      >
        {String(number).padStart(2, "0")}
      </button>
    );
  };

  /*
    ============================================================
    NORMAL BUS ITEM
    ============================================================
  */

  const renderNormalBusItem = (item, rowIndex, itemIndex) => {
    /*
      Empty position / aisle
    */
    if (item === null || item === undefined) {
      return (
        <div
          className={SeatSelectioncss.aisle}
          key={`aisle-${rowIndex}-${itemIndex}`}
        />
      );
    }

    /*
      Object-based layout item
    */
    if (typeof item === "object") {
      if (item.type === "door") {
        return (
          <div
            className={SeatSelectioncss.door}
            key={`door-${rowIndex}-${itemIndex}`}
          >
            Door
          </div>
        );
      }

      if (item.type === "seat") {
        return renderSeat(item.value);
      }

      return null;
    }

    /*
      Normal numeric seat
    */
    if (typeof item === "number") {
      return renderSeat(item);
    }

    return null;
  };

  /*
    ============================================================
    NORMAL BUS
    ============================================================
  */

  const renderNormalBus = () => {
    return (
      <div className={SeatSelectioncss.busLayout}>
        {/*
          DRIVER
        */}
        <div className={SeatSelectioncss.driverArea}>
          <div className={SeatSelectioncss.driver}>
            <div className={SeatSelectioncss.steering}>
              <GiSteeringWheel />
            </div>

            <span>Driver</span>
          </div>
        </div>

        {/*
          BUS SEATS

          DO NOT CHANGE THIS STRUCTURE.
        */}
        <div className={SeatSelectioncss.busRows}>
          {layout.rows.map((row, rowIndex) => {
            /*
                The last row with five numeric
                seats uses the full-width rear layout.
              */
            const isRearRow =
              row.length === 5 && row.every((item) => typeof item === "number");

            return (
              <div
                key={`row-${rowIndex}`}
                className={`${SeatSelectioncss.busRow} ${
                  isRearRow ? SeatSelectioncss.fullRow : ""
                }`}
              >
                {row.map((item, itemIndex) =>
                  renderNormalBusItem(item, rowIndex, itemIndex),
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /*
    ============================================================
    HIACE ITEM
    ============================================================
  */

  const renderHiaceItem = (item, rowIndex, itemIndex) => {
    /*
      Empty position
    */
    if (item === null || item === undefined) {
      return (
        <div
          className={SeatSelectioncss.hiaceEmpty}
          key={`empty-${rowIndex}-${itemIndex}`}
        />
      );
    }

    /*
      Safety check
    */
    if (typeof item !== "object") {
      return null;
    }

    /*
      Passenger seat
    */
    if (item.type === "seat") {
      return (
        <div
          className={SeatSelectioncss.hiaceSeatWrapper}
          key={`hiace-seat-${rowIndex}-${itemIndex}`}
        >
          {renderSeat(item.value)}
        </div>
      );
    }

    /*
      Driver
    */
    if (item.type === "driver") {
      return (
        <div
          className={SeatSelectioncss.hiaceDriver}
          key={`driver-${rowIndex}-${itemIndex}`}
        >
          <div className={SeatSelectioncss.steering}>
            <GiSteeringWheel />
          </div>

          <span>Driver</span>
        </div>
      );
    }

    /*
      Door
    */
    if (item.type === "door") {
      return (
        <div
          className={SeatSelectioncss.hiaceDoor}
          key={`hiace-door-${rowIndex}-${itemIndex}`}
        >
          Door
        </div>
      );
    }

    return null;
  };

  /*
    ============================================================
    HIACE
    ============================================================
  */

  const renderHiace = () => {
    return (
      <div className={SeatSelectioncss.hiaceLayout}>
        <div className={SeatSelectioncss.hiaceRows}>
          {layout.rows.map((row, rowIndex) => (
            <div
              className={SeatSelectioncss.hiaceRow}
              key={`hiace-row-${rowIndex}`}
            >
              {row.map((item, itemIndex) =>
                renderHiaceItem(item, rowIndex, itemIndex),
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  /*
    ============================================================
    BUILD CURRENT LEG
    ============================================================

    This creates a clean object representing the
    seat-selection result for the current leg.

    We use this for both departure and return.
    ============================================================
  */

  const buildCurrentLeg = () => {
    return {
      bus,

      scheduleId,

      from,

      to,

      travelDate: departureDate,

      departureDate,

      returnDate,

      departureTime,

      arrivalTime,

      pickupStopId: pickupStopId || null,

      pickupPoint: pickupPoint || null,

      pickupAddress: pickupAddress || null,

      pickupTime: pickupTime || null,

      dropoffStopId: dropoffStopId || null,

      dropoffPoint: dropoffPoint || null,

      dropoffAddress: dropoffAddress || null,

      dropoffTime: dropoffTime || null,

      selectedSeats: [...selectedSeats],

      fare: safeSeatPrice,

      totalFare,
    };
  };

  /*
    ============================================================
    CONTINUE
    ============================================================

    ONE-WAY
    --------

      Seat Selection
          ↓
      Passenger Details


    ROUND-TRIP DEPARTURE
    --------------------

      Departure Seat Selection
          ↓
      Find Buses
      Pokhara → Kathmandu
          ↓
      Return Seat Selection


    ROUND-TRIP RETURN
    -----------------

      Return Seat Selection
          ↓
      Passenger Details


    IMPORTANT:

    We DO NOT create the booking here.

    The final booking is created later by Payment,
    after both legs have been collected.
    ============================================================
  */

  const handleContinue = () => {
    if (selectedSeats.length === 0) {
      return;
    }

    /*
      ========================================================
      ONE-WAY
      ========================================================
    */

    if (tripType !== "roundtrip") {
      const bookingState = {
        /*
          Bus / schedule
        */
        bus,

        scheduleId,

        /*
          Route
        */
        from,

        to,

        /*
          Dates
        */
        departureDate,

        returnDate: "",

        tripType: "oneway",

        /*
          Time
        */
        departureTime,

        arrivalTime,

        /*
          Pickup
        */
        pickupStopId: pickupStopId || null,

        pickupPoint,

        pickupAddress,

        pickupTime: pickupTime || null,

        /*
          Drop-off
        */
        dropoffStopId: dropoffStopId || null,

        dropoffPoint,

        dropoffAddress,

        dropoffTime: dropoffTime || null,

        /*
          Seats
        */
        selectedSeats: [...selectedSeats],

        /*
          Fare
        */
        fare: safeSeatPrice,

        totalFare,
      };

      const token = localStorage.getItem("token");

      /*
        Login before continuing.
      */
      if (!token) {
        navigate("/login", {
          state: {
            fromBooking: true,

            bookingState,
          },
        });

        return;
      }

      navigate("/passenger-details", {
        state: bookingState,
      });

      return;
    }

    /*
      ========================================================
      ROUND-TRIP DEPARTURE
      ========================================================

      We have now selected:

        Kathmandu → Pokhara
        outbound seats

      Save that as departureLeg.

      Then go back to FindBuses and search:

        Pokhara → Kathmandu

      using returnDate.
    */

    if (isRoundTrip && isDepartureLeg) {
      const currentDepartureLeg = buildCurrentLeg();

      navigate("/find-buses", {
        state: {
          /*
            Round-trip search
          */
          tripType: "roundtrip",

          roundTripStage: "return",

          /*
            REVERSE THE ROUTE
          */
          from: to,

          to: from,

          /*
            The return date becomes the
            search date on FindBuses.
          */
          departureDate: returnDate,

          returnDate,

          /*
            Preserve the completed
            outbound leg.
          */
          departureLeg: currentDepartureLeg,
        },
      });

      return;
    }

    /*
      ========================================================
      ROUND-TRIP RETURN
      ========================================================

      At this point:

        departureLeg = completed outbound leg

        current selection = completed return leg

      Now send BOTH legs to PassengerDetails.
    */

    if (isRoundTrip && isReturnLeg) {
      if (!departureLeg) {
        setSeatError(
          "Departure journey information is missing. Please select the departure bus again.",
        );

        return;
      }

      const currentReturnLeg = buildCurrentLeg();

      const bookingState = {
        tripType: "roundtrip",

        /*
          OUTBOUND
        */
        departureLeg: {
          ...departureLeg,
        },

        /*
          RETURN
        */
        returnLeg: currentReturnLeg,

        /*
          Keep the original
          return date available.
        */
        returnDate: returnDate,

        /*
          Convenience fields for
          older passenger/payment
          code until they are updated.
        */
        departureDate: departureLeg.travelDate || departureLeg.departureDate,

        bus: departureLeg.bus,

        scheduleId: departureLeg.scheduleId,

        from: departureLeg.from,

        to: departureLeg.to,

        selectedSeats: departureLeg.selectedSeats,

        totalFare:
          Number(departureLeg.totalFare || 0) +
          Number(currentReturnLeg.totalFare || 0),
      };

      const token = localStorage.getItem("token");

      /*
        Login before continuing.
      */
      if (!token) {
        navigate("/login", {
          state: {
            fromBooking: true,

            bookingState,
          },
        });

        return;
      }

      navigate("/passenger-details", {
        state: bookingState,
      });

      return;
    }
  };

  /*
    ============================================================
    NO BUS
    ============================================================
  */

  if (!bus) {
    return (
      <div className={SeatSelectioncss.page}>
        <div className={SeatSelectioncss.emptyState}>
          <h2>No bus selected</h2>

          <p>Please return to the bus search page.</p>

          <button
            type="button"
            className={SeatSelectioncss.backButton}
            onClick={() => navigate("/find-buses")}
          >
            <FaArrowLeft />
            Back to Buses
          </button>
        </div>
      </div>
    );
  }

  /*
    ============================================================
    PAGE
    ============================================================
  */

  return (
    <div className={SeatSelectioncss.page}>
      <div className={SeatSelectioncss.container}>
        {/*
          BACK
        */}
        <button
          type="button"
          className={SeatSelectioncss.backLink}
          onClick={() => navigate(-1)}
        >
          <FaArrowLeft />
          Back
        </button>

        {/*
          HEADER
        */}
        <div className={SeatSelectioncss.header}>
          <div>
            <h1>Select Your Seat</h1>

            <p>Choose your preferred seat for the journey.</p>
          </div>

          <div className={SeatSelectioncss.busName}>
            <FaBus />

            <span>
              {bus.operator || bus.operator_name || bus.busName || "Bus"}
            </span>
          </div>
        </div>

        {/*
          ROUND-TRIP LEG INDICATOR

          This does not modify your seat
          layout. It simply tells the user
          which leg they are selecting.
        */}
        {isRoundTrip && (
          <div className={SeatSelectioncss.tripCard}>
            <div className={SeatSelectioncss.location}>
              <span>
                {isReturnLeg ? "Return Journey" : "Departure Journey"}
              </span>

              <strong>
                {from} → {to}
              </strong>
            </div>

            <div className={SeatSelectioncss.date}>
              <FaCalendarAlt />

              <span>{formatDate(departureDate)}</span>
            </div>
          </div>
        )}

        {/*
          NORMAL TRIP CARD
        */}
        {!isRoundTrip && (
          <div className={SeatSelectioncss.tripCard}>
            <div className={SeatSelectioncss.location}>
              <span>{from || "Departure"}</span>

              <strong>{formatTime(departureTime)}</strong>
            </div>

            <div className={SeatSelectioncss.tripLine}>
              <span />

              <FaArrowRight />

              <span />
            </div>

            <div className={SeatSelectioncss.location}>
              <span>{to || "Destination"}</span>

              <strong>{formatTime(arrivalTime)}</strong>
            </div>

            <div className={SeatSelectioncss.date}>
              <FaCalendarAlt />

              <span>{formatDate(departureDate)}</span>
            </div>
          </div>
        )}

        {/*
          ERROR
        */}
        {seatError && (
          <div className={SeatSelectioncss.errorMessage}>{seatError}</div>
        )}

        {/*
          MAIN CONTENT
        */}
        <div className={SeatSelectioncss.content}>
          {/*
            SEAT CARD
          */}
          <div className={SeatSelectioncss.seatCard}>
            <div className={SeatSelectioncss.cardHeader}>
              <div>
                <h2>Choose Seats</h2>

                <p>
                  {isHiace
                    ? "Select your preferred seat"
                    : "Select one or more available seats"}
                </p>
              </div>
            </div>

            {/*
              SEAT LAYOUT

              IMPORTANT:

              EXACT SAME BUS / HIACE
              STRUCTURE AS YOUR CURRENT
              CODE.
            */}
            {loadingSeats ? (
              <div className={SeatSelectioncss.loading}>Loading seats...</div>
            ) : (
              <div className={SeatSelectioncss.layoutWrapper}>
                {isHiace ? renderHiace() : renderNormalBus()}
              </div>
            )}

            {/*
              LEGEND
            */}
            <div className={SeatSelectioncss.legend}>
              <div>
                <span
                  className={`${SeatSelectioncss.legendSeat} ${SeatSelectioncss.available}`}
                />
                Available
              </div>

              <div>
                <span
                  className={`${SeatSelectioncss.legendSeat} ${SeatSelectioncss.selected}`}
                />
                Selected
              </div>

              <div>
                <span
                  className={`${SeatSelectioncss.legendSeat} ${SeatSelectioncss.booked}`}
                />
                Booked
              </div>
            </div>
          </div>

          {/*
            BOOKING SUMMARY
          */}
          <div className={SeatSelectioncss.summaryCard}>
            <h2>Booking Summary</h2>

            {/*
              ROUTE
            */}
            <div className={SeatSelectioncss.summaryRoute}>
              <div>
                <FaMapMarkerAlt />

                <span>{from || "Departure"}</span>
              </div>

              <FaArrowRight />

              <div>
                <FaMapMarkerAlt />

                <span>{to || "Destination"}</span>
              </div>
            </div>

            {/*
              DATE
            */}
            <div className={SeatSelectioncss.summaryItem}>
              <span>Travel Date</span>

              <strong>{formatDate(departureDate)}</strong>
            </div>

            {/*
              SEATS
            */}
            <div className={SeatSelectioncss.summaryItem}>
              <span>Selected Seats</span>

              <strong>
                {selectedSeats.length > 0
                  ? [...selectedSeats]
                      .sort((a, b) => a - b)
                      .map((seat) => String(seat).padStart(2, "0"))
                      .join(", ")
                  : "None"}
              </strong>
            </div>

            {/*
              PRICE
            */}
            <div className={SeatSelectioncss.summaryItem}>
              <span>Price per Seat</span>

              <strong>Rs. {safeSeatPrice.toLocaleString()}</strong>
            </div>

            {/*
              PICKUP
            */}
            {pickupPoint && (
              <div className={SeatSelectioncss.summaryItem}>
                <span>Pickup Point</span>

                <strong>{pickupPoint}</strong>
              </div>
            )}

            {/*
              DROP-OFF
            */}
            {dropoffPoint && (
              <div className={SeatSelectioncss.summaryItem}>
                <span>Drop-off Point</span>

                <strong>{dropoffPoint}</strong>
              </div>
            )}

            {/*
              TOTAL
            */}
            <div className={SeatSelectioncss.total}>
              <span>Total Fare</span>

              <strong>Rs. {totalFare.toLocaleString()}</strong>
            </div>

            {/*
              CONTINUE

              Label changes for round-trip
              so the user knows what happens
              next.
            */}
            <button
              type="button"
              className={SeatSelectioncss.continueButton}
              onClick={handleContinue}
              disabled={
                selectedSeats.length === 0 || loadingSeats || Boolean(seatError)
              }
            >
              {isRoundTrip && isDepartureLeg
                ? "Select Return Bus"
                : isRoundTrip && isReturnLeg
                  ? "Continue to Passenger Details"
                  : "Continue"}

              <FaArrowRight />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
