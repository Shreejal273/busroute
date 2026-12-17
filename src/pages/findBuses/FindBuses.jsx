import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaChair,
  FaChevronDown,
  FaExchangeAlt,
  FaFilter,
  FaMoon,
  FaSnowflake,
  FaMapMarkerAlt,
  FaStar,
  FaSun,
  FaTint,
  FaWifi,
  FaBolt,
} from "react-icons/fa";

import FindBusescss from "./FindBuses.module.css";

const API_URL = "http://localhost:5000/api";

export default function FindBuses() {
  const location = useLocation();
  const navigate = useNavigate();

  const searchData = location.state || {};

  const roundTripStage = searchData.roundTripStage || "departure";

  const isReturnSearch =
    searchData.tripType === "roundtrip" && roundTripStage === "return";

  const [from, setFrom] = useState(searchData.from || "");
  const [to, setTo] = useState(searchData.to || "");

  const [departureDate, setDepartureDate] = useState(
    searchData.departureDate || "",
  );

  const [returnDate, setReturnDate] = useState(searchData.returnDate || "");
  const [tripType, setTripType] = useState(searchData.tripType || "oneway");

  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(true);
  const [locationError, setLocationError] = useState("");

  const [busType, setBusType] = useState("all");
  const [schedule, setSchedule] = useState("all");
  const [sortBy, setSortBy] = useState("recommended");

  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(false);

  const [hasSearched, setHasSearched] = useState(
    Boolean(searchData.from && searchData.to && searchData.departureDate),
  );

  const [error, setError] = useState("");

  const today = new Date().toISOString().split("T")[0];

  // Load active cities from the database.
  useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        setLocationError("");

        const response = await fetch(`${API_URL}/route-cities`);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch stop locations.");
        }

        if (!Array.isArray(data)) {
          throw new Error("Invalid stop locations response.");
        }

        // Extract unique city names from the API response.
        const uniqueCities = [
          ...new Set(
            data
              .map((location) =>
                typeof location === "string"
                  ? location.trim()
                  : location.city?.trim(),
              )
              .filter(Boolean),
          ),
        ].sort((a, b) => a.localeCompare(b));

        setCities(uniqueCities);
      } catch (error) {
        console.error("Fetch cities error:", error);
        setLocationError("Unable to load cities. Please try again.");
      } finally {
        setLoadingCities(false);
      }
    };

    fetchCities();
  }, []);

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "";

    const [hours, minutes] = String(time).split(":");
    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const calculateDuration = (departure, arrival) => {
    if (!departure || !arrival) return "";

    const [departureHours, departureMinutes] = String(departure)
      .split(":")
      .map(Number);

    const [arrivalHours, arrivalMinutes] = String(arrival)
      .split(":")
      .map(Number);

    const departureTotal = departureHours * 60 + departureMinutes;

    let arrivalTotal = arrivalHours * 60 + arrivalMinutes;

    if (arrivalTotal < departureTotal) {
      arrivalTotal += 24 * 60;
    }

    const difference = arrivalTotal - departureTotal;
    const hours = Math.floor(difference / 60);
    const minutes = difference % 60;

    if (minutes === 0) return `${hours}h`;

    return `${hours}h ${minutes}m`;
  };

  const normalizeFacilities = (facilities) => {
    if (!facilities) return [];

    if (Array.isArray(facilities)) {
      return facilities;
    }

    return String(facilities)
      .split(",")
      .map((facility) => facility.trim())
      .filter(Boolean);
  };

  const getDisplayFacility = (facility) => {
    const value = String(facility).trim().toLowerCase();

    if (value === "wifi" || value === "wi-fi") {
      return "Wi-Fi";
    }

    if (
      value === "charging" ||
      value === "charging port" ||
      value === "charging ports"
    ) {
      return "Charging Port";
    }

    if (value === "ac" || value === "air conditioning") {
      return "AC";
    }

    if (value === "water bottle" || value === "water") {
      return "Water Bottle";
    }

    return facility;
  };

  const getScheduleType = (departureTime) => {
    if (!departureTime) return "day";

    const [hours] = String(departureTime).split(":");
    const hour = Number(hours);

    return hour >= 18 || hour < 6 ? "night" : "day";
  };

  const transformBusData = (bus) => {
    const facilities = normalizeFacilities(bus.facilities).map(
      getDisplayFacility,
    );

    return {
      id: bus.schedule_id,
      scheduleId: bus.schedule_id,
      busId: bus.bus_id,
      operator: bus.operator_name,
      type: bus.bus_type,
      vehicleClass: bus.bus_type,
      busNumber: bus.bus_number,
      rating: 4.5,
      reviews: 0,
      departureTime: bus.departure_time,
      arrivalTime: bus.arrival_time,
      departure: formatTime(bus.departure_time),
      arrival: formatTime(bus.arrival_time),
      duration: calculateDuration(bus.departure_time, bus.arrival_time),
      from: bus.origin,
      to: bus.destination,
      fare: Number(bus.fare) || 0,
      totalSeats: Number(bus.total_seats) || 0,
      bookedSeats: Number(bus.booked_seats || 0),
      availableSeats: Number(bus.available_seats || 0),
      facilities,
      schedule: getScheduleType(bus.departure_time),
      travelDate: bus.travel_date || null,

      pickupStopId: null,
      pickupPoint: "",
      pickupAddress: "",
      pickupTime: null,

      dropoffStopId: null,
      dropoffPoint: "",
      dropoffAddress: "",
      dropoffTime: null,

      pickupPoints: [],
      dropoffPoints: [],
    };
  };

  // Load pickup and drop-off locations for a schedule.
  const loadScheduleStops = async (bus) => {
    try {
      const response = await fetch(
        `${API_URL}/schedule-stops/${bus.scheduleId}`,
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load schedule stops.");
      }

      const pickupPoints = Array.isArray(data.pickupPoints)
        ? data.pickupPoints
        : [];

      const dropoffPoints = Array.isArray(data.dropoffPoints)
        ? data.dropoffPoints
        : [];

      const firstPickup = pickupPoints[0] || null;
      const firstDropoff = dropoffPoints[0] || null;

      return {
        ...bus,

        pickupStopId: firstPickup?.stop_id || null,
        pickupPoint: firstPickup?.stop_name || "",
        pickupAddress: firstPickup?.address || "",
        pickupTime: firstPickup?.stop_time || null,

        dropoffStopId: firstDropoff?.stop_id || null,
        dropoffPoint: firstDropoff?.stop_name || "",
        dropoffAddress: firstDropoff?.address || "",
        dropoffTime: firstDropoff?.stop_time || null,

        pickupPoints,
        dropoffPoints,
      };
    } catch (error) {
      console.error(
        `Failed to load stops for schedule ${bus.scheduleId}:`,
        error,
      );

      return bus;
    }
  };

  // Fetch buses from the backend.
  const fetchBuses = async () => {
    if (!from || !to || !departureDate) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const url =
        `${API_URL}/buses` +
        `?from=${encodeURIComponent(from)}` +
        `&to=${encodeURIComponent(to)}` +
        `&date=${encodeURIComponent(departureDate)}`;

      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch buses.");
      }

      const transformedBuses = Array.isArray(data)
        ? data.map(transformBusData)
        : [];

      const busesWithStops = await Promise.all(
        transformedBuses.map((bus) => loadScheduleStops(bus)),
      );

      setBuses(busesWithStops);
      setHasSearched(true);
    } catch (error) {
      console.error("Bus search error:", error);

      setBuses([]);

      setError(
        error.message ||
          "Unable to load buses. Please make sure the BusRoute backend is running.",
      );

      setHasSearched(true);
    } finally {
      setLoading(false);
    }
  };

  // Automatically search when arriving from the homepage.
  useEffect(() => {
    if (searchData.from && searchData.to && searchData.departureDate) {
      fetchBuses();
    }
  }, []);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setError("");
    setHasSearched(false);
    setBuses([]);
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    setError("");

    if (!from) {
      setError("Please select your departure city.");
      return;
    }

    if (!to) {
      setError("Please select your destination city.");
      return;
    }

    if (from === to) {
      setError("Departure and destination cities cannot be the same.");
      return;
    }

    if (!departureDate) {
      setError("Please select your departure date.");
      return;
    }

    if (tripType === "roundtrip" && !returnDate) {
      setError("Please select your return date.");
      return;
    }

    if (
      tripType === "roundtrip" &&
      returnDate < departureDate &&
      !isReturnSearch
    ) {
      setError("Return date cannot be before departure date.");
      return;
    }

    await fetchBuses();
  };

  const handleClearFilters = () => {
    setBusType("all");
    setSchedule("all");
    setSortBy("recommended");
  };

  const filteredBuses = useMemo(() => {
    if (!hasSearched) return [];

    const results = buses.filter((bus) => {
      const matchesType = busType === "all" || bus.type === busType;

      const matchesSchedule = schedule === "all" || bus.schedule === schedule;

      return matchesType && matchesSchedule;
    });

    return [...results].sort((a, b) => {
      if (sortBy === "priceLow") {
        return a.fare - b.fare;
      }

      if (sortBy === "priceHigh") {
        return b.fare - a.fare;
      }

      if (sortBy === "rating") {
        return b.rating - a.rating;
      }

      if (sortBy === "departure") {
        return a.departure.localeCompare(b.departure);
      }

      return b.rating - a.rating;
    });
  }, [hasSearched, buses, busType, schedule, sortBy]);

  // Continue to seat selection.
  const handleSelectSeat = (bus) => {
    if (tripType !== "roundtrip") {
      navigate("/seat-selection", {
        state: {
          bus,
          scheduleId: bus.scheduleId,
          from: bus.from,
          to: bus.to,
          departureDate,
          returnDate: "",
          tripType: "oneway",

          departureTime: bus.departureTime,
          arrivalTime: bus.arrivalTime,

          pickupStopId: bus.pickupStopId || null,
          pickupPoint: bus.pickupPoint,
          pickupAddress: bus.pickupAddress,
          pickupTime: bus.pickupTime || null,

          dropoffStopId: bus.dropoffStopId || null,
          dropoffPoint: bus.dropoffPoint,
          dropoffAddress: bus.dropoffAddress,
          dropoffTime: bus.dropoffTime || null,

          pickupPoints: bus.pickupPoints || [],
          dropoffPoints: bus.dropoffPoints || [],

          legType: "departure",
        },
      });

      return;
    }

    // First leg of a round trip.
    if (!isReturnSearch) {
      navigate("/seat-selection", {
        state: {
          bus,
          scheduleId: bus.scheduleId,
          from: bus.from,
          to: bus.to,
          departureDate,
          returnDate,
          tripType: "roundtrip",

          departureTime: bus.departureTime,
          arrivalTime: bus.arrivalTime,

          pickupStopId: bus.pickupStopId || null,
          pickupPoint: bus.pickupPoint,
          pickupAddress: bus.pickupAddress,
          pickupTime: bus.pickupTime || null,

          dropoffStopId: bus.dropoffStopId || null,
          dropoffPoint: bus.dropoffPoint,
          dropoffAddress: bus.dropoffAddress,
          dropoffTime: bus.dropoffTime || null,

          pickupPoints: bus.pickupPoints || [],
          dropoffPoints: bus.dropoffPoints || [],

          legType: "departure",
        },
      });

      return;
    }

    // Return leg of a round trip.
    navigate("/seat-selection", {
      state: {
        bus,
        scheduleId: bus.scheduleId,
        from: bus.from,
        to: bus.to,
        departureDate,
        returnDate: searchData.returnDate || returnDate,
        tripType: "roundtrip",

        departureTime: bus.departureTime,
        arrivalTime: bus.arrivalTime,

        pickupStopId: bus.pickupStopId || null,
        pickupPoint: bus.pickupPoint,
        pickupAddress: bus.pickupAddress,
        pickupTime: bus.pickupTime || null,

        dropoffStopId: bus.dropoffStopId || null,
        dropoffPoint: bus.dropoffPoint,
        dropoffAddress: bus.dropoffAddress,
        dropoffTime: bus.dropoffTime || null,

        pickupPoints: bus.pickupPoints || [],
        dropoffPoints: bus.dropoffPoints || [],

        legType: "return",
        departureLeg: searchData.departureLeg || null,
      },
    });
  };

  const getFacilityIcon = (facility) => {
    switch (facility) {
      case "Wi-Fi":
        return <FaWifi />;

      case "Charging Port":
        return <FaBolt />;

      case "AC":
        return <FaSnowflake />;

      case "Water Bottle":
        return <FaTint />;

      default:
        return null;
    }
  };

  const handleResetSearch = () => {
    setFrom("");
    setTo("");
    setDepartureDate("");
    setReturnDate("");
    setTripType("oneway");

    setBusType("all");
    setSchedule("all");
    setSortBy("recommended");

    setHasSearched(false);
    setBuses([]);
    setError("");
  };

  const pageTitle = isReturnSearch
    ? "Select your return bus"
    : hasSearched
      ? "Available Buses"
      : "Find your bus";

  const pageDescription = isReturnSearch
    ? "Choose a bus for your return journey."
    : hasSearched
      ? "Compare buses, schedules, fares, and available seats."
      : "Select your route and travel date to see available buses.";

  return (
    <main className={FindBusescss.page}>
      <section className={FindBusescss.headerSection}>
        <div className={FindBusescss.container}>
          <span className={FindBusescss.eyebrow}>BUSROUTE · FIND BUSES</span>

          <h1>{pageTitle}</h1>
          <p>{pageDescription}</p>

          {isReturnSearch && (
            <div>
              <strong>Return journey</strong>
              <span>
                {" "}
                · {from} → {to}
              </span>
            </div>
          )}
        </div>
      </section>

      <section className={FindBusescss.searchSection}>
        <div className={FindBusescss.container}>
          <form className={FindBusescss.searchCard} onSubmit={handleSearch}>
            {!isReturnSearch && (
              <div className={FindBusescss.tripType}>
                <button
                  type="button"
                  className={
                    tripType === "oneway" ? FindBusescss.activeTrip : ""
                  }
                  onClick={() => {
                    setTripType("oneway");
                    setReturnDate("");
                    setError("");
                    setHasSearched(false);
                    setBuses([]);
                  }}
                >
                  One Way
                </button>

                <button
                  type="button"
                  className={
                    tripType === "roundtrip" ? FindBusescss.activeTrip : ""
                  }
                  onClick={() => {
                    setTripType("roundtrip");
                    setError("");
                    setHasSearched(false);
                    setBuses([]);
                  }}
                >
                  Round Trip
                </button>
              </div>
            )}

            <div
              className={`${FindBusescss.searchFields} ${
                tripType === "roundtrip" ? FindBusescss.roundTripFields : ""
              }`}
            >
              <div className={FindBusescss.field}>
                <FaMapMarkerAlt />

                <div>
                  <label htmlFor="from">From</label>

                  <div className={FindBusescss.selectWrapper}>
                    <select
                      id="from"
                      value={from}
                      disabled={isReturnSearch || loadingCities}
                      onChange={(e) => {
                        setFrom(e.target.value);
                        setError("");
                        setHasSearched(false);
                        setBuses([]);
                      }}
                    >
                      <option value="" disabled>
                        {loadingCities
                          ? "Loading cities..."
                          : "Select departure city"}
                      </option>

                      {from && !cities.includes(from) && (
                        <option value={from}>{from}</option>
                      )}

                      {cities.map((city) => (
                        <option key={city} value={city} disabled={city === to}>
                          {city}
                        </option>
                      ))}
                    </select>

                    <FaChevronDown />
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={FindBusescss.swapButton}
                onClick={handleSwap}
                aria-label="Swap departure and destination"
                title="Swap"
                disabled={isReturnSearch}
              >
                <FaExchangeAlt />
              </button>

              <div className={FindBusescss.field}>
                <FaMapMarkerAlt />

                <div>
                  <label htmlFor="to">To</label>

                  <div className={FindBusescss.selectWrapper}>
                    <select
                      id="to"
                      value={to}
                      disabled={isReturnSearch || loadingCities}
                      onChange={(e) => {
                        setTo(e.target.value);
                        setError("");
                        setHasSearched(false);
                        setBuses([]);
                      }}
                    >
                      <option value="" disabled>
                        {loadingCities
                          ? "Loading cities..."
                          : "Select destination city"}
                      </option>

                      {to && !cities.includes(to) && (
                        <option value={to}>{to}</option>
                      )}

                      {cities.map((city) => (
                        <option
                          key={city}
                          value={city}
                          disabled={city === from}
                        >
                          {city}
                        </option>
                      ))}
                    </select>

                    <FaChevronDown />
                  </div>
                </div>
              </div>

              <div className={FindBusescss.field}>
                <FaCalendarAlt />

                <div>
                  <label htmlFor="departureDate">
                    {isReturnSearch ? "Return" : "Departure"}
                  </label>

                  <input
                    id="departureDate"
                    type="date"
                    min={isReturnSearch ? returnDate || today : today}
                    value={departureDate}
                    disabled={isReturnSearch}
                    onChange={(e) => {
                      setDepartureDate(e.target.value);

                      if (returnDate && e.target.value > returnDate) {
                        setReturnDate("");
                      }

                      setError("");
                      setHasSearched(false);
                      setBuses([]);
                    }}
                  />
                </div>
              </div>

              {tripType === "roundtrip" && !isReturnSearch && (
                <div className={FindBusescss.field}>
                  <FaCalendarAlt />

                  <div>
                    <label htmlFor="returnDate">Return</label>

                    <input
                      id="returnDate"
                      type="date"
                      min={departureDate || today}
                      value={returnDate}
                      onChange={(e) => {
                        setReturnDate(e.target.value);
                        setError("");
                        setHasSearched(false);
                        setBuses([]);
                      }}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className={FindBusescss.searchButton}
                disabled={loading || loadingCities || cities.length === 0}
              >
                {loading
                  ? "Searching..."
                  : isReturnSearch
                    ? "Search Return Buses"
                    : "Search Buses"}

                {!loading && <FaArrowRight />}
              </button>
            </div>

            {locationError && (
              <p className={FindBusescss.error}>{locationError}</p>
            )}

            {error && <p className={FindBusescss.error}>{error}</p>}
          </form>
        </div>
      </section>

      {!hasSearched ? (
        <section className={FindBusescss.emptySection}>
          <div className={FindBusescss.container}>
            <div className={FindBusescss.emptySearch}>
              <div className={FindBusescss.emptyIcon}>
                <FaBus />
              </div>

              <h2>
                {isReturnSearch
                  ? "Choose your return bus"
                  : "Where would you like to go?"}
              </h2>

              <p>
                {isReturnSearch
                  ? "Select a return bus for your journey."
                  : "Select your departure city, destination, and travel date above to find available buses."}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className={FindBusescss.resultsSection}>
          <div className={FindBusescss.container}>
            <div className={FindBusescss.resultsHeader}>
              <div>
                <span>
                  {isReturnSearch ? "RETURN BUS SEARCH" : "SEARCH RESULTS"}
                </span>

                <h2>
                  {filteredBuses.length}{" "}
                  {filteredBuses.length === 1 ? "Bus" : "Buses"} Available
                </h2>

                <div className={FindBusescss.routeSummary}>
                  <strong>{from}</strong>
                  <FaArrowRight />
                  <strong>{to}</strong>
                </div>

                <p>
                  <FaCalendarAlt />
                  Travel Date: <strong>{formatDate(departureDate)}</strong>
                </p>

                {tripType === "roundtrip" && returnDate && (
                  <p>
                    <FaCalendarAlt />
                    Return Date: <strong>{formatDate(returnDate)}</strong>
                  </p>
                )}
              </div>

              <div className={FindBusescss.filterControls}>
                <div className={FindBusescss.filterItem}>
                  <FaFilter />

                  <select
                    value={busType}
                    onChange={(e) => setBusType(e.target.value)}
                  >
                    <option value="all">All Vehicle Types</option>
                    <option value="Hiace">Hiace</option>
                    <option value="Deluxe">Deluxe</option>
                    <option value="Tourist">Tourist</option>
                    <option value="Super Deluxe">Super Deluxe</option>
                  </select>
                </div>

                <select
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                >
                  <option value="all">Day & Night</option>
                  <option value="day">Day</option>
                  <option value="night">Night</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="recommended">Recommended</option>
                  <option value="priceLow">Price: Low to High</option>
                  <option value="priceHigh">Price: High to Low</option>
                  <option value="rating">Highest Rating</option>
                  <option value="departure">Departure Time</option>
                </select>

                {(busType !== "all" ||
                  schedule !== "all" ||
                  sortBy !== "recommended") && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className={FindBusescss.clearButton}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className={FindBusescss.noResults}>
                <FaBus />
                <h2>Searching for buses...</h2>
                <p>Please wait while we load available buses.</p>
              </div>
            ) : filteredBuses.length === 0 ? (
              <div className={FindBusescss.noResults}>
                <FaBus />
                <h2>No buses available</h2>
                <p>
                  We couldn't find any buses for this route with the selected
                  filters.
                </p>

                <button type="button" onClick={handleResetSearch}>
                  Search Another Route
                </button>
              </div>
            ) : (
              <div className={FindBusescss.busList}>
                {filteredBuses.map((bus) => (
                  <article key={bus.id} className={FindBusescss.busCard}>
                    <div className={FindBusescss.busMain}>
                      <div className={FindBusescss.busTop}>
                        <div className={FindBusescss.busTitle}>
                          <div className={FindBusescss.busIcon}>
                            <FaBus />
                          </div>

                          <div>
                            <span>{bus.operator}</span>
                            <h3>{bus.type}</h3>

                            {bus.busNumber && <small>{bus.busNumber}</small>}
                          </div>
                        </div>

                        <div className={FindBusescss.busMeta}>
                          <div className={FindBusescss.rating}>
                            <FaStar />
                            <strong>{bus.rating}</strong>
                            <span>({bus.reviews})</span>
                          </div>

                          <div
                            className={
                              bus.schedule === "night"
                                ? FindBusescss.nightBadge
                                : FindBusescss.dayBadge
                            }
                          >
                            {bus.schedule === "night" ? <FaMoon /> : <FaSun />}

                            {bus.schedule === "night" ? "Night" : "Day"}
                          </div>
                        </div>
                      </div>

                      <div className={FindBusescss.route}>
                        <div>
                          <span>Departure</span>
                          <strong>{bus.departure}</strong>
                          <small>{bus.from}</small>
                        </div>

                        <div className={FindBusescss.routeMiddle}>
                          <span>{bus.duration}</span>

                          <div>
                            <span></span>
                            <FaArrowRight />
                            <span></span>
                          </div>
                        </div>

                        <div className={FindBusescss.arrival}>
                          <span>Arrival</span>
                          <strong>{bus.arrival}</strong>
                          <small>{bus.to}</small>
                        </div>
                      </div>

                      <div className={FindBusescss.travelDate}>
                        <FaCalendarAlt />

                        <div>
                          <span>Travel Date</span>
                          <strong>{formatDate(departureDate)}</strong>
                        </div>
                      </div>

                      <div className={FindBusescss.locationDetails}>
                        <div>
                          <FaMapMarkerAlt />

                          <div>
                            <span>Pickup Point</span>

                            <strong>
                              {bus.pickupPoint || "Not configured"}
                            </strong>

                            <small>
                              {bus.pickupAddress ||
                                "Schedule stop address not configured"}
                            </small>

                            {bus.pickupTime && (
                              <small>{formatTime(bus.pickupTime)}</small>
                            )}
                          </div>
                        </div>

                        <div>
                          <FaMapMarkerAlt />

                          <div>
                            <span>Drop-off Point</span>

                            <strong>
                              {bus.dropoffPoint || "Not configured"}
                            </strong>

                            <small>
                              {bus.dropoffAddress ||
                                "Schedule stop address not configured"}
                            </small>

                            {bus.dropoffTime && (
                              <small>{formatTime(bus.dropoffTime)}</small>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={FindBusescss.facilities}>
                        {bus.facilities.map((facility) => (
                          <span key={facility}>
                            {getFacilityIcon(facility)}
                            {facility}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={FindBusescss.busAction}>
                      <div>
                        <span>Fare per seat</span>
                        <strong>Rs. {bus.fare.toLocaleString()}</strong>
                      </div>

                      <div className={FindBusescss.availableSeats}>
                        <FaChair />
                        <span>{bus.availableSeats} seats available</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectSeat(bus)}
                        disabled={bus.availableSeats <= 0}
                      >
                        {isReturnSearch ? "Select Return Seat" : "Select Seat"}

                        <FaArrowRight />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
