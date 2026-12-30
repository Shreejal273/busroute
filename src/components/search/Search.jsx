import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaExchangeAlt,
  FaSearch,
  FaChevronDown,
} from "react-icons/fa";

import Searchcss from "./Search.module.css";

const API_URL = "http://localhost:5000/api";

export default function Search() {
  const navigate = useNavigate();

  const [tripType, setTripType] = useState("oneway");

  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(true);
  const [locationError, setLocationError] = useState("");

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        setLocationError("");

        const response = await fetch(`${API_URL}/route-cities`);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load cities.");
        }

        if (!Array.isArray(data)) {
          throw new Error("Invalid cities response.");
        }

        const uniqueCities = [
          ...new Set(
            data
              .map((city) => {
                if (typeof city === "string") {
                  return city.trim();
                }

                if (city && typeof city.city === "string") {
                  return city.city.trim();
                }

                return "";
              })
              .filter(Boolean),
          ),
        ].sort((a, b) => a.localeCompare(b));

        setCities(uniqueCities);
      } catch (err) {
        console.error("Fetch cities error:", err);
        setLocationError("Unable to load cities. Please try again.");
      } finally {
        setLoadingCities(false);
      }
    };

    fetchCities();
  }, []);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setError("");
  };

  const handleSearch = (e) => {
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

    if (tripType === "roundtrip" && returnDate < departureDate) {
      setError("Return date cannot be before departure date.");
      return;
    }

    navigate("/find-buses", {
      state: {
        from,
        to,
        departureDate,
        returnDate: tripType === "roundtrip" ? returnDate : "",
        tripType,
      },
    });
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div
      className={`${Searchcss.search} ${
        tripType === "roundtrip" ? Searchcss.roundTripSearch : ""
      }`}
    >
      <form className={Searchcss.searchBox} onSubmit={handleSearch}>
        <div className={Searchcss.tripType}>
          <button
            type="button"
            className={
              tripType === "oneway" ? Searchcss.selected : Searchcss.tripButton
            }
            onClick={() => {
              setTripType("oneway");
              setReturnDate("");
              setError("");
            }}
          >
            One Way
          </button>

          <button
            type="button"
            className={
              tripType === "roundtrip"
                ? Searchcss.selected
                : Searchcss.tripButton
            }
            onClick={() => {
              setTripType("roundtrip");
              setError("");
            }}
          >
            Round Trip
          </button>
        </div>

        <div className={Searchcss.searchFields}>
          <div className={Searchcss.inputGroup}>
            <FaMapMarkerAlt className={Searchcss.icon} />

            <div className={Searchcss.fieldContent}>
              <label htmlFor="from">From</label>

              <div className={Searchcss.selectWrapper}>
                <select
                  id="from"
                  value={from}
                  disabled={loadingCities || cities.length === 0}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setError("");
                  }}
                >
                  <option value="" disabled>
                    {loadingCities
                      ? "Loading cities..."
                      : "Select departure city"}
                  </option>

                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>

                <FaChevronDown className={Searchcss.selectArrow} />
              </div>
            </div>
          </div>

          <button
            type="button"
            className={Searchcss.swapButton}
            onClick={handleSwap}
            aria-label="Swap departure and destination"
            title="Swap"
          >
            <FaExchangeAlt />
          </button>

          <div className={Searchcss.inputGroup}>
            <FaMapMarkerAlt className={Searchcss.icon} />

            <div className={Searchcss.fieldContent}>
              <label htmlFor="to">To</label>

              <div className={Searchcss.selectWrapper}>
                <select
                  id="to"
                  value={to}
                  disabled={loadingCities || cities.length === 0}
                  onChange={(e) => {
                    setTo(e.target.value);
                    setError("");
                  }}
                >
                  <option value="" disabled>
                    {loadingCities
                      ? "Loading cities..."
                      : "Select destination city"}
                  </option>

                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>

                <FaChevronDown className={Searchcss.selectArrow} />
              </div>
            </div>
          </div>

          <div className={Searchcss.inputGroup}>
            <FaCalendarAlt className={Searchcss.icon} />

            <div className={Searchcss.fieldContent}>
              <label htmlFor="departureDate">Departure</label>

              <input
                id="departureDate"
                type="date"
                value={departureDate}
                min={today}
                onChange={(e) => {
                  setDepartureDate(e.target.value);

                  if (returnDate && e.target.value > returnDate) {
                    setReturnDate("");
                  }

                  setError("");
                }}
              />
            </div>
          </div>

          {tripType === "roundtrip" && (
            <div className={Searchcss.inputGroup}>
              <FaCalendarAlt className={Searchcss.icon} />

              <div className={Searchcss.fieldContent}>
                <label htmlFor="returnDate">Return</label>

                <input
                  id="returnDate"
                  type="date"
                  value={returnDate}
                  min={departureDate || today}
                  onChange={(e) => {
                    setReturnDate(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className={Searchcss.searchButton}
            disabled={loadingCities || cities.length === 0}
          >
            <FaSearch />
            <span>Search Buses</span>
          </button>
        </div>

        {locationError && <p className={Searchcss.error}>{locationError}</p>}

        {error && <p className={Searchcss.error}>{error}</p>}
      </form>
    </div>
  );
}
