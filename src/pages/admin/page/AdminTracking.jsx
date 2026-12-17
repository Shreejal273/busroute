import React, { useCallback, useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

import "leaflet/dist/leaflet.css";

import {
  FaBus,
  FaMapMarkerAlt,
  FaRoute,
  FaUser,
  FaSyncAlt,
  FaClock,
  FaExclamationTriangle,
} from "react-icons/fa";

import { useAuth } from "../../../context/AuthContext.jsx";
import styles from "./AdminTracking.module.css";

const API_URL = "http://localhost:5000";
const REFRESH_INTERVAL = 10000;

const busMarkerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function formatDateTime(value) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}

function formatTime(value) {
  if (!value) {
    return "Not available";
  }

  if (String(value).includes("T")) {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }

  return String(value).slice(0, 5);
}

function getCoordinates(trip) {
  const latitude = Number(trip.latitude);
  const longitude = Number(trip.longitude);

  if (
    trip.latitude === null ||
    trip.latitude === undefined ||
    trip.longitude === null ||
    trip.longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return [latitude, longitude];
}

function RecenterMap({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, Math.max(map.getZoom(), 13));
    }
  }, [map, position]);

  return null;
}

function TrackingMap({ trips, selectedTrip, onSelectTrip }) {
  const selectedPosition = selectedTrip ? getCoordinates(selectedTrip) : null;

  return (
    <div className={styles.mapWrapper}>
      <MapContainer
        center={[28.3949, 84.124]}
        zoom={7}
        scrollWheelZoom
        className={styles.map}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {selectedPosition && <RecenterMap position={selectedPosition} />}

        {trips.map((trip) => {
          const position = getCoordinates(trip);

          if (!position) {
            return null;
          }

          return (
            <Marker
              key={trip.assignment_id}
              position={position}
              icon={busMarkerIcon}
              eventHandlers={{
                click: () => onSelectTrip(trip),
              }}
            >
              <Popup>
                <div className={styles.popup}>
                  <strong>Bus {trip.bus_number || "Not available"}</strong>

                  <span>
                    {trip.origin} → {trip.destination}
                  </span>

                  <span>Driver: {trip.driver_name || "Not available"}</span>

                  <span>
                    Last GPS update: {formatDateTime(trip.last_location_update)}
                  </span>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <div className={styles.mapLegend}>
        <span className={styles.legendDot} />
        Bus location
      </div>
    </div>
  );
}

export default function AdminTracking() {
  const { token } = useAuth();

  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState(null);

  const fetchTrips = useCallback(
    async (showLoading = false) => {
      if (!token) {
        setLoading(false);
        setError("Please login with an admin account.");
        return;
      }

      try {
        if (showLoading) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        const response = await fetch(`${API_URL}/api/admin/tracking/trips`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Cache-Control": "no-cache",
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load active trips.");
        }

        const activeTrips = Array.isArray(data.trips) ? data.trips : [];

        setTrips(activeTrips);
        setLastRefresh(new Date());
        setError("");

        setSelectedTrip((current) => {
          if (!current) {
            return null;
          }

          return (
            activeTrips.find(
              (trip) => trip.assignment_id === current.assignment_id,
            ) || null
          );
        });
      } catch (err) {
        console.error("Admin tracking error:", err);
        setError(err.message || "Unable to load active trips.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    fetchTrips(true);

    const interval = setInterval(() => {
      fetchTrips(false);
    }, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchTrips]);

  const handleSelectTrip = (trip) => {
    setSelectedTrip(trip);
  };

  const handleRefresh = () => {
    fetchTrips(false);
  };

  const tripsWithLocation = trips.filter((trip) => getCoordinates(trip));

  const tripsWithoutLocation = trips.length - tripsWithLocation.length;

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <h2>Loading live tracking</h2>
          <p>Getting active trips and bus locations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>BUSROUTE ADMINISTRATION</span>

          <h1>Live Bus Tracking</h1>

          <p>Monitor buses whose drivers have started their trips.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <FaSyncAlt className={refreshing ? styles.spinning : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className={styles.errorMessage}>
          <FaExclamationTriangle />
          <span>{error}</span>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaBus />
          </div>

          <div>
            <span>Active Trips</span>
            <strong>{trips.length}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaMapMarkerAlt />
          </div>

          <div>
            <span>Buses With GPS</span>
            <strong>{tripsWithLocation.length}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaClock />
          </div>

          <div>
            <span>Waiting For GPS</span>
            <strong>{tripsWithoutLocation}</strong>
          </div>
        </div>
      </div>

      <div className={styles.refreshInfo}>
        <span>
          <span className={styles.liveDot} />
          Automatically refreshing every 10 seconds
        </span>

        <span>
          Last refreshed:{" "}
          {lastRefresh ? lastRefresh.toLocaleTimeString() : "Not available"}
        </span>
      </div>

      <section className={styles.mapCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Bus Locations</h2>
            <p>Select a bus marker or trip below to view its location.</p>
          </div>

          <FaMapMarkerAlt />
        </div>

        <TrackingMap
          trips={trips}
          selectedTrip={selectedTrip}
          onSelectTrip={handleSelectTrip}
        />
      </section>

      {selectedTrip && (
        <section className={styles.selectedCard}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.eyebrow}>SELECTED TRIP</span>
              <h2>Bus {selectedTrip.bus_number || "Not available"}</h2>
            </div>

            <button
              type="button"
              className={styles.clearButton}
              onClick={() => setSelectedTrip(null)}
            >
              Clear selection
            </button>
          </div>

          <div className={styles.detailGrid}>
            <div>
              <FaRoute />
              <span>Route</span>
              <strong>
                {selectedTrip.origin} → {selectedTrip.destination}
              </strong>
            </div>

            <div>
              <FaUser />
              <span>Driver</span>
              <strong>{selectedTrip.driver_name || "Not available"}</strong>
            </div>

            <div>
              <FaBus />
              <span>Bus Type</span>
              <strong>{selectedTrip.bus_type || "Not available"}</strong>
            </div>

            <div>
              <FaClock />
              <span>Trip Started</span>
              <strong>{formatDateTime(selectedTrip.started_at)}</strong>
            </div>

            <div>
              <FaMapMarkerAlt />
              <span>Last GPS Update</span>
              <strong>
                {formatDateTime(selectedTrip.last_location_update)}
              </strong>
            </div>

            <div>
              <FaMapMarkerAlt />
              <span>Coordinates</span>
              <strong>
                {getCoordinates(selectedTrip)
                  ? `${Number(selectedTrip.latitude).toFixed(6)}, ${Number(
                      selectedTrip.longitude,
                    ).toFixed(6)}`
                  : "Waiting for GPS"}
              </strong>
            </div>
          </div>
        </section>
      )}

      <section className={styles.tripsCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Active Trips</h2>
            <p>All trips currently marked as in progress.</p>
          </div>

          <span className={styles.tripCount}>
            {trips.length} {trips.length === 1 ? "trip" : "trips"}
          </span>
        </div>

        {trips.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <FaBus />
            </div>

            <h3>No active trips</h3>

            <p>Trips will appear here after drivers start their journeys.</p>
          </div>
        ) : (
          <div className={styles.tripList}>
            {trips.map((trip) => {
              const hasLocation = Boolean(getCoordinates(trip));
              const isSelected =
                selectedTrip?.assignment_id === trip.assignment_id;

              return (
                <button
                  type="button"
                  key={trip.assignment_id}
                  className={`${styles.tripItem} ${
                    isSelected ? styles.selectedTrip : ""
                  }`}
                  onClick={() => handleSelectTrip(trip)}
                >
                  <div className={styles.tripBusIcon}>
                    <FaBus />
                  </div>

                  <div className={styles.tripMain}>
                    <strong>Bus {trip.bus_number || "Not available"}</strong>

                    <span>
                      {trip.origin} → {trip.destination}
                    </span>

                    <small>Driver: {trip.driver_name || "Not available"}</small>
                  </div>

                  <div className={styles.tripStatus}>
                    <span
                      className={
                        hasLocation ? styles.gpsAvailable : styles.gpsWaiting
                      }
                    >
                      {hasLocation ? "GPS available" : "Waiting for GPS"}
                    </span>

                    <small>{formatTime(trip.departure_time)}</small>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
