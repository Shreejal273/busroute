import React, { useEffect, useMemo, useRef, useState } from "react";

import {
  FaEye,
  FaTimes,
  FaTicketAlt,
  FaUser,
  FaBus,
  FaMapMarkerAlt,
  FaCalendarAlt,
} from "react-icons/fa";

const API_URL = "http://localhost:5000/api";
const ITEMS_PER_PAGE = 10;

function BookedManage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tripTypeFilter, setTripTypeFilter] = useState("all");
  const [travelDateFilter, setTravelDateFilter] = useState("all");
  const [customTravelDate, setCustomTravelDate] = useState("");

  const [sortBy, setSortBy] = useState("travel-asc");
  const [currentPage, setCurrentPage] = useState(1);

  const tableWrapperRef = useRef(null);
  const floatingScrollRef = useRef(null);
  const floatingScrollContentRef = useRef(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    statusFilter,
    tripTypeFilter,
    travelDateFilter,
    customTravelDate,
    sortBy,
  ]);

  useEffect(() => {
    document.body.style.overflow = selectedBooking ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedBooking]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Admin login session not found.");
        return;
      }

      const response = await fetch(`${API_URL}/admin/bookings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch bookings.");
      }

      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Admin bookings error:", err);
      setError(err.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  };

  const getTravelDate = (booking) => {
    const legs = Array.isArray(booking?.legs) ? booking.legs : [];

    const departureLeg =
      legs.find((leg) => leg?.leg_type === "departure") || legs[0];

    return String(
      departureLeg?.travel_date ||
        booking?.travel_date ||
        booking?.travelDate ||
        "",
    ).slice(0, 10);
  };

  const getBookingDateValue = (booking) => {
    const value =
      booking?.booking_date ||
      booking?.bookingDate ||
      booking?.created_at ||
      booking?.createdAt ||
      "";

    const parsed = new Date(value);

    return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
  };

  const getPassengerName = (booking) => {
    const name = `${booking?.first_name || ""} ${
      booking?.last_name || ""
    }`.trim();

    return name || booking?.username || "Unknown";
  };

  const getTripType = (booking) => {
    const value = String(booking?.trip_type || "").toLowerCase();

    if (value === "roundtrip" || value === "round_trip") {
      return "roundtrip";
    }

    const legs = Array.isArray(booking?.legs) ? booking.legs : [];

    if (legs.some((leg) => leg?.leg_type === "return")) {
      return "roundtrip";
    }

    return "oneway";
  };

  const getTripTypeLabel = (booking) => {
    return getTripType(booking) === "roundtrip" ? "Round Trip" : "One Way";
  };

  const formatDate = (date) => {
    if (!date) {
      return "—";
    }

    const raw = String(date).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [year, month, day] = raw.split("-").map(Number);

      const value = new Date(year, month - 1, day);

      return value.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }

    const value = new Date(raw);

    if (Number.isNaN(value.getTime())) {
      return raw;
    }

    return value.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) {
      return "—";
    }

    const parts = String(time).split(":");

    if (parts.length < 2) {
      return time;
    }

    const hour = Number(parts[0]);
    const minute = parts[1];

    if (Number.isNaN(hour)) {
      return time;
    }

    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${minute} ${suffix}`;
  };

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "confirmed") {
      return "statusConfirmed";
    }

    if (value === "cancelled") {
      return "statusCancelled";
    }

    if (value === "completed") {
      return "statusCompleted";
    }

    return "statusDefault";
  };

  const summaryCounts = useMemo(() => {
    return {
      all: bookings.length,
      confirmed: bookings.filter(
        (booking) =>
          String(booking.booking_status || "").toLowerCase() === "confirmed",
      ).length,
      cancelled: bookings.filter(
        (booking) =>
          String(booking.booking_status || "").toLowerCase() === "cancelled",
      ).length,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayString = `${today.getFullYear()}-${String(
      today.getMonth() + 1,
    ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const tomorrowString = `${tomorrow.getFullYear()}-${String(
      tomorrow.getMonth() + 1,
    ).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

    const filtered = bookings.filter((booking) => {
      const passengerName = getPassengerName(booking).toLowerCase();

      const mobile = String(booking?.mobile || "").toLowerCase();

      const bookingId = String(
        booking?.booking_id || booking?.bookingId || "",
      ).toLowerCase();

      const username = String(booking?.username || "").toLowerCase();

      const email = String(
        booking?.email || booking?.passenger_email || "",
      ).toLowerCase();

      const matchesSearch =
        !query ||
        bookingId.includes(query) ||
        passengerName.includes(query) ||
        mobile.includes(query) ||
        username.includes(query) ||
        email.includes(query);

      const bookingStatus = String(booking?.booking_status || "").toLowerCase();

      const matchesStatus =
        statusFilter === "all" || bookingStatus === statusFilter.toLowerCase();

      const matchesTripType =
        tripTypeFilter === "all" || getTripType(booking) === tripTypeFilter;

      const travelDate = getTravelDate(booking);

      let matchesTravelDate = true;

      if (travelDateFilter === "today") {
        matchesTravelDate = travelDate === todayString;
      }

      if (travelDateFilter === "tomorrow") {
        matchesTravelDate = travelDate === tomorrowString;
      }

      if (travelDateFilter === "custom") {
        matchesTravelDate =
          !customTravelDate || travelDate === customTravelDate;
      }

      return (
        matchesSearch && matchesStatus && matchesTripType && matchesTravelDate
      );
    });

    return [...filtered].sort((first, second) => {
      if (sortBy === "travel-asc") {
        return getTravelDate(first).localeCompare(getTravelDate(second));
      }

      if (sortBy === "travel-desc") {
        return getTravelDate(second).localeCompare(getTravelDate(first));
      }

      if (sortBy === "booking-desc") {
        return getBookingDateValue(second) - getBookingDateValue(first);
      }

      if (sortBy === "booking-asc") {
        return getBookingDateValue(first) - getBookingDateValue(second);
      }

      if (sortBy === "fare-desc") {
        return Number(second?.total_fare || 0) - Number(first?.total_fare || 0);
      }

      if (sortBy === "fare-asc") {
        return Number(first?.total_fare || 0) - Number(second?.total_fare || 0);
      }

      return 0;
    });
  }, [
    bookings,
    search,
    statusFilter,
    tripTypeFilter,
    travelDateFilter,
    customTravelDate,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / ITEMS_PER_PAGE),
  );

  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredBookings.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredBookings, currentPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    const tableWrapper = tableWrapperRef.current;
    const floatingScroll = floatingScrollRef.current;
    const floatingScrollContent = floatingScrollContentRef.current;

    if (!tableWrapper || !floatingScroll || !floatingScrollContent) {
      return undefined;
    }

    let frameId = null;

    const updateFloatingScroll = () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }

      frameId = requestAnimationFrame(() => {
        const rect = tableWrapper.getBoundingClientRect();

        const hasHorizontalOverflow =
          tableWrapper.scrollWidth > tableWrapper.clientWidth + 1;

        const tableVisible = rect.bottom > 0 && rect.top < window.innerHeight;

        if (selectedBooking || !hasHorizontalOverflow || !tableVisible) {
          floatingScroll.style.display = "none";
          return;
        }

        floatingScroll.style.display = "block";

        floatingScrollContent.style.width = `${tableWrapper.scrollWidth}px`;

        const left = Math.max(8, rect.left);
        const availableWidth = window.innerWidth - left - 8;
        const width = Math.min(rect.width, availableWidth);

        floatingScroll.style.left = `${left}px`;
        floatingScroll.style.width = `${Math.max(0, width)}px`;

        if (Math.abs(floatingScroll.scrollLeft - tableWrapper.scrollLeft) > 1) {
          floatingScroll.scrollLeft = tableWrapper.scrollLeft;
        }
      });
    };

    const handleTableScroll = () => {
      if (Math.abs(floatingScroll.scrollLeft - tableWrapper.scrollLeft) > 1) {
        floatingScroll.scrollLeft = tableWrapper.scrollLeft;
      }
    };

    const handleFloatingScroll = () => {
      if (Math.abs(floatingScroll.scrollLeft - tableWrapper.scrollLeft) > 1) {
        tableWrapper.scrollLeft = floatingScroll.scrollLeft;
      }
    };

    tableWrapper.addEventListener("scroll", handleTableScroll, {
      passive: true,
    });

    floatingScroll.addEventListener("scroll", handleFloatingScroll, {
      passive: true,
    });

    window.addEventListener("scroll", updateFloatingScroll, {
      passive: true,
    });

    window.addEventListener("resize", updateFloatingScroll);

    const resizeObserver = new ResizeObserver(updateFloatingScroll);

    resizeObserver.observe(tableWrapper);

    const table = tableWrapper.querySelector("table");

    if (table) {
      resizeObserver.observe(table);
    }

    updateFloatingScroll();

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }

      tableWrapper.removeEventListener("scroll", handleTableScroll);

      floatingScroll.removeEventListener("scroll", handleFloatingScroll);

      window.removeEventListener("scroll", updateFloatingScroll);
      window.removeEventListener("resize", updateFloatingScroll);

      resizeObserver.disconnect();
    };
  }, [paginatedBookings.length, selectedBooking]);

  const renderPagination = () => {
    if (totalPages <= 1) {
      return null;
    }

    const pages = [];

    if (totalPages <= 7) {
      for (let page = 1; page <= totalPages; page += 1) {
        pages.push(page);
      }
    } else {
      pages.push(1);

      if (currentPage > 4) {
        pages.push("left-ellipsis");
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let page = start; page <= end; page += 1) {
        pages.push(page);
      }

      if (currentPage < totalPages - 3) {
        pages.push("right-ellipsis");
      }

      pages.push(totalPages);
    }

    return (
      <div style={styles.pagination}>
        <div style={styles.paginationInfo}>
          Showing{" "}
          {filteredBookings.length === 0
            ? 0
            : (currentPage - 1) * ITEMS_PER_PAGE + 1}
          {" - "}
          {Math.min(
            currentPage * ITEMS_PER_PAGE,
            filteredBookings.length,
          )} of {filteredBookings.length}
        </div>

        <div style={styles.paginationControls}>
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage === 1}
            style={{
              ...styles.pageButton,
              ...(currentPage === 1 ? styles.pageButtonDisabled : {}),
            }}
          >
            Previous
          </button>

          {pages.map((page, index) => {
            if (typeof page !== "number") {
              return (
                <span key={`${page}-${index}`} style={styles.ellipsis}>
                  …
                </span>
              );
            }

            const active = page === currentPage;

            return (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                style={{
                  ...styles.pageNumber,
                  ...(active ? styles.pageNumberActive : {}),
                }}
              >
                {page}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setCurrentPage((page) => Math.min(totalPages, page + 1))
            }
            disabled={currentPage === totalPages}
            style={{
              ...styles.pageButton,
              ...(currentPage === totalPages ? styles.pageButtonDisabled : {}),
            }}
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loading}>Loading bookings...</div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <span style={styles.eyebrow}>BUSROUTE · OPERATIONS</span>

          <h2 style={styles.title}>Bookings</h2>

          <p style={styles.subtitle}>
            Manage customer bookings and trip information.
          </p>
        </div>

        <div style={styles.headerCount}>
          <FaTicketAlt />
          <span>{bookings.length} bookings</span>
        </div>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.summaryGrid}>
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          style={{
            ...styles.summaryCard,
            ...(statusFilter === "all" ? styles.summaryCardActive : {}),
          }}
        >
          <span style={styles.summaryLabel}>All Bookings</span>

          <strong style={styles.summaryValue}>{summaryCounts.all}</strong>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("confirmed")}
          style={{
            ...styles.summaryCard,
            ...(statusFilter === "confirmed" ? styles.summaryCardActive : {}),
          }}
        >
          <span style={styles.summaryLabel}>Confirmed</span>

          <strong
            style={{
              ...styles.summaryValue,
              color: "#15803d",
            }}
          >
            {summaryCounts.confirmed}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("cancelled")}
          style={{
            ...styles.summaryCard,
            ...(statusFilter === "cancelled" ? styles.summaryCardActive : {}),
          }}
        >
          <span style={styles.summaryLabel}>Cancelled</span>

          <strong
            style={{
              ...styles.summaryValue,
              color: "#dc2626",
            }}
          >
            {summaryCounts.cancelled}
          </strong>
        </button>
      </div>

      <div style={styles.filtersCard}>
        <div style={styles.filterRow}>
          <div style={styles.searchWrapper}>
            <input
              type="text"
              placeholder="Search booking, passenger, mobile, username or email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={styles.search}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            style={styles.select}
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={tripTypeFilter}
            onChange={(event) => setTripTypeFilter(event.target.value)}
            style={styles.select}
          >
            <option value="all">All Trips</option>
            <option value="oneway">One Way</option>
            <option value="roundtrip">Round Trip</option>
          </select>

          <select
            value={travelDateFilter}
            onChange={(event) => setTravelDateFilter(event.target.value)}
            style={styles.select}
          >
            <option value="all">All Travel Dates</option>
            <option value="today">Today</option>
            <option value="tomorrow">Tomorrow</option>
            <option value="custom">Custom Date</option>
          </select>

          {travelDateFilter === "custom" && (
            <input
              type="date"
              value={customTravelDate}
              onChange={(event) => setCustomTravelDate(event.target.value)}
              style={styles.dateInput}
            />
          )}

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            style={styles.select}
          >
            <option value="travel-asc">Travel Date: Earliest</option>

            <option value="travel-desc">Travel Date: Latest</option>

            <option value="booking-desc">Booking Date: Newest</option>

            <option value="booking-asc">Booking Date: Oldest</option>

            <option value="fare-desc">Fare: Highest</option>

            <option value="fare-asc">Fare: Lowest</option>
          </select>

          <button
            type="button"
            onClick={fetchBookings}
            style={styles.refreshButton}
          >
            Refresh
          </button>
        </div>

        <div style={styles.filterSummary}>
          <span>
            {filteredBookings.length} booking
            {filteredBookings.length === 1 ? "" : "s"} shown
          </span>

          {(search ||
            statusFilter !== "all" ||
            tripTypeFilter !== "all" ||
            travelDateFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setTripTypeFilter("all");
                setTravelDateFilter("all");
                setCustomTravelDate("");
              }}
              style={styles.clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div style={styles.tableCard}>
        {filteredBookings.length === 0 ? (
          <div style={styles.empty}>
            <FaTicketAlt style={styles.emptyIcon} />

            <h3>No bookings found</h3>

            <p>There are no bookings matching your current filters.</p>
          </div>
        ) : (
          <div ref={tableWrapperRef} style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Booking</th>
                  <th style={styles.th}>Passenger</th>
                  <th style={styles.th}>Journey</th>
                  <th style={styles.th}>Travel Date</th>
                  <th style={styles.th}>Seats</th>
                  <th style={styles.th}>Total</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {paginatedBookings.map((booking) => {
                  const legs = Array.isArray(booking.legs) ? booking.legs : [];

                  const departureLeg =
                    legs.find((leg) => leg?.leg_type === "departure") ||
                    legs[0];

                  const returnLeg = legs.find(
                    (leg) => leg?.leg_type === "return",
                  );

                  const seats = legs.flatMap((leg) =>
                    Array.isArray(leg?.seats) ? leg.seats : [],
                  );

                  return (
                    <tr key={booking.booking_id} style={styles.tr}>
                      <td style={styles.td}>
                        <strong>#{booking.booking_id}</strong>

                        <small style={styles.bookingDate}>
                          Booked{" "}
                          {formatDate(
                            booking.booking_date || booking.bookingDate,
                          )}
                        </small>
                      </td>

                      <td style={styles.td}>
                        <div style={styles.passenger}>
                          <strong>{getPassengerName(booking)}</strong>

                          <small>
                            {booking.mobile || booking.username || "—"}
                          </small>
                        </div>
                      </td>

                      <td style={styles.td}>
                        <div style={styles.journeyCell}>
                          <span>{departureLeg?.origin || "—"}</span>

                          <span>→</span>

                          <span>{departureLeg?.destination || "—"}</span>
                        </div>

                        <span style={styles.tripType}>
                          {getTripTypeLabel(booking)}
                        </span>

                        {returnLeg && (
                          <div style={styles.returnText}>
                            Return: {returnLeg.origin} → {returnLeg.destination}
                          </div>
                        )}
                      </td>

                      <td style={styles.td}>
                        {formatDate(getTravelDate(booking))}
                      </td>

                      <td style={styles.td}>
                        {seats.length > 0 ? seats.join(", ") : "—"}
                      </td>

                      <td style={styles.td}>
                        <strong>
                          Rs. {Number(booking.total_fare || 0).toLocaleString()}
                        </strong>
                      </td>

                      <td style={styles.td}>
                        <span
                          style={{
                            ...styles.status,
                            ...styles[getStatusClass(booking.booking_status)],
                          }}
                        >
                          {booking.booking_status || "Unknown"}
                        </span>
                      </td>

                      <td style={styles.td}>
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          style={styles.viewButton}
                        >
                          <FaEye />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {filteredBookings.length > 0 && (
        <div
          ref={floatingScrollRef}
          style={styles.floatingHorizontalScroll}
          aria-label="Bookings table horizontal scroll"
        >
          <div
            ref={floatingScrollContentRef}
            style={styles.floatingHorizontalScrollContent}
          />
        </div>
      )}

      {renderPagination()}

      {selectedBooking && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>
                  Booking #{selectedBooking.booking_id}
                </h2>

                <span
                  style={{
                    ...styles.status,
                    ...styles[getStatusClass(selectedBooking.booking_status)],
                  }}
                >
                  {selectedBooking.booking_status}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                style={styles.closeButton}
                aria-label="Close booking details"
              >
                <FaTimes />
              </button>
            </div>

            <div style={styles.modalBody}>
              <section style={styles.infoSection}>
                <h3 style={styles.sectionTitle}>
                  <FaUser />
                  Passenger
                </h3>

                <div style={styles.passengerGrid}>
                  <div>
                    <span style={styles.label}>Name</span>

                    <strong>{getPassengerName(selectedBooking)}</strong>
                  </div>

                  <div>
                    <span style={styles.label}>Mobile</span>

                    <strong>{selectedBooking.mobile || "—"}</strong>
                  </div>

                  <div>
                    <span style={styles.label}>Username</span>

                    <strong>{selectedBooking.username || "—"}</strong>
                  </div>

                  <div>
                    <span style={styles.label}>Payment</span>

                    <strong>{selectedBooking.payment_method || "—"}</strong>
                  </div>

                  <div>
                    <span style={styles.label}>Email</span>

                    <strong>
                      {selectedBooking.email ||
                        selectedBooking.passenger_email ||
                        "—"}
                    </strong>
                  </div>

                  <div>
                    <span style={styles.label}>Trip Type</span>

                    <strong>{getTripTypeLabel(selectedBooking)}</strong>
                  </div>
                </div>
              </section>

              {Array.isArray(selectedBooking.legs) &&
                selectedBooking.legs.map((leg, index) => (
                  <section
                    key={leg.booking_leg_id || index}
                    style={styles.legCard}
                  >
                    <div style={styles.legHeader}>
                      <div>
                        <span style={styles.legLabel}>
                          {leg.leg_type === "return"
                            ? "RETURN JOURNEY"
                            : "DEPARTURE JOURNEY"}
                        </span>

                        <h3 style={styles.routeTitle}>
                          {leg.origin} → {leg.destination}
                        </h3>
                      </div>

                      <div style={styles.legFare}>
                        Rs. {Number(leg.fare || 0).toLocaleString()} / seat
                      </div>
                    </div>

                    <div style={styles.legGrid}>
                      <div style={styles.detail}>
                        <FaCalendarAlt />

                        <div>
                          <span style={styles.label}>Travel Date</span>

                          <strong>{formatDate(leg.travel_date)}</strong>
                        </div>
                      </div>

                      <div style={styles.detail}>
                        <FaBus />

                        <div>
                          <span style={styles.label}>Bus</span>

                          <strong>{leg.bus_number || "—"}</strong>

                          <small style={styles.smallText}>
                            {leg.operator_name || "—"} · {leg.bus_type || "—"}
                          </small>
                        </div>
                      </div>

                      <div style={styles.detail}>
                        <FaMapMarkerAlt />

                        <div>
                          <span style={styles.label}>Pickup</span>

                          <strong>{leg.pickup_point || "—"}</strong>

                          <small style={styles.smallText}>
                            {formatTime(leg.pickup_time)}
                          </small>
                        </div>
                      </div>

                      <div style={styles.detail}>
                        <FaMapMarkerAlt />

                        <div>
                          <span style={styles.label}>Drop-off</span>

                          <strong>{leg.dropoff_point || "—"}</strong>

                          <small style={styles.smallText}>
                            {formatTime(leg.dropoff_time)}
                          </small>
                        </div>
                      </div>
                    </div>

                    <div style={styles.seatRow}>
                      <strong>Seats</strong>

                      <div style={styles.seats}>
                        {leg.seats?.length
                          ? leg.seats.map((seat) => (
                              <span key={seat} style={styles.seat}>
                                {seat}
                              </span>
                            ))
                          : "—"}
                      </div>
                    </div>
                  </section>
                ))}

              <section style={styles.totalSection}>
                <div>
                  <span style={styles.label}>Payment Status</span>

                  <strong>{selectedBooking.payment_status || "—"}</strong>
                </div>

                <div style={styles.totalBox}>
                  <span>Total Fare</span>

                  <strong>
                    Rs.{" "}
                    {Number(selectedBooking.total_fare || 0).toLocaleString()}
                  </strong>
                </div>
              </section>
            </div>

            <div style={styles.modalFooter}>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                style={styles.closeFooterButton}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    padding: "30px",
    maxWidth: "1500px",
    margin: "0 auto",
    boxSizing: "border-box",
  },

  eyebrow: {
    display: "block",
    marginBottom: "7px",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "1.4px",
    color: "#64748b",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "20px",
    marginBottom: "24px",
  },

  title: {
    margin: 0,
    fontSize: "28px",
    color: "#0f172a",
  },

  subtitle: {
    margin: "6px 0 0",
    color: "#6b7280",
  },

  headerCount: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 14px",
    border: "1px solid #e5e7eb",
    borderRadius: "9px",
    background: "#fff",
    fontWeight: "600",
    color: "#475569",
  },

  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "14px",
    marginBottom: "20px",
  },

  summaryCard: {
    minHeight: "92px",
    padding: "17px",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    background: "#fff",
    textAlign: "left",
    cursor: "pointer",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
  },

  summaryCardActive: {
    borderColor: "#93c5fd",
    boxShadow: "0 0 0 2px rgba(37, 99, 235, 0.08)",
  },

  summaryLabel: {
    display: "block",
    marginBottom: "8px",
    color: "#64748b",
    fontSize: "12px",
    fontWeight: "700",
  },

  summaryValue: {
    color: "#0f172a",
    fontSize: "28px",
    lineHeight: 1,
  },

  filtersCard: {
    marginBottom: "20px",
    padding: "18px",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    background: "#fff",
  },

  filterRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    alignItems: "center",
  },

  searchWrapper: {
    flex: "1 1 300px",
    minWidth: "250px",
  },

  search: {
    width: "100%",
    height: "42px",
    padding: "0 13px",
    boxSizing: "border-box",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
  },

  select: {
    height: "42px",
    padding: "0 12px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#fff",
    color: "#374151",
    fontSize: "13px",
  },

  dateInput: {
    height: "42px",
    padding: "0 12px",
    boxSizing: "border-box",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#fff",
    color: "#374151",
    fontSize: "13px",
  },

  refreshButton: {
    height: "42px",
    padding: "0 18px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "600",
  },

  filterSummary: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginTop: "14px",
    paddingTop: "14px",
    borderTop: "1px solid #f1f5f9",
    color: "#64748b",
    fontSize: "13px",
  },

  clearFilters: {
    border: "none",
    background: "transparent",
    color: "#2563eb",
    cursor: "pointer",
    fontWeight: "700",
    padding: 0,
  },

  tableCard: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    overflow: "hidden",
  },

  tableWrapper: {
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "1180px",
  },

  th: {
    textAlign: "left",
    padding: "14px",
    background: "#f9fafb",
    borderBottom: "1px solid #e5e7eb",
    fontSize: "12px",
    color: "#4b5563",
    fontWeight: "800",
    whiteSpace: "nowrap",
  },

  td: {
    padding: "15px 14px",
    borderBottom: "1px solid #f0f0f0",
    verticalAlign: "top",
    fontSize: "14px",
    color: "#334155",
  },

  tr: {
    background: "#fff",
  },

  bookingDate: {
    display: "block",
    marginTop: "5px",
    color: "#94a3b8",
    fontSize: "11px",
  },

  passenger: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  journeyCell: {
    display: "flex",
    gap: "5px",
    alignItems: "center",
    fontWeight: "600",
    whiteSpace: "nowrap",
  },

  tripType: {
    display: "inline-block",
    marginTop: "5px",
    fontSize: "11px",
    color: "#2563eb",
    fontWeight: "700",
  },

  returnText: {
    marginTop: "4px",
    fontSize: "11px",
    color: "#6b7280",
  },

  status: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "700",
    textTransform: "capitalize",
    whiteSpace: "nowrap",
  },

  statusConfirmed: {
    background: "#dcfce7",
    color: "#166534",
  },

  statusCancelled: {
    background: "#fee2e2",
    color: "#991b1b",
  },

  statusCompleted: {
    background: "#dbeafe",
    color: "#1d4ed8",
  },

  statusDefault: {
    background: "#e5e7eb",
    color: "#374151",
  },

  viewButton: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    padding: "8px 12px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    background: "#fff",
    color: "#374151",
    cursor: "pointer",
    fontWeight: "600",
    whiteSpace: "nowrap",
  },

  floatingHorizontalScroll: {
    position: "fixed",
    display: "none",
    bottom: "14px",
    height: "14px",
    overflowX: "auto",
    overflowY: "hidden",
    zIndex: 1200,
    padding: "0 2px",
    border: "1px solid #e2e8f0",
    borderRadius: "999px",
    background: "#ffffff",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.16)",
    scrollbarColor: "#94a3b8 #e2e8f0",
    scrollbarWidth: "auto",
  },

  floatingHorizontalScrollContent: {
    height: "1px",
  },

  loading: {
    padding: "60px",
    textAlign: "center",
    color: "#6b7280",
  },

  error: {
    padding: "12px 15px",
    marginBottom: "20px",
    borderRadius: "8px",
    background: "#fee2e2",
    color: "#991b1b",
  },

  empty: {
    padding: "70px 20px",
    textAlign: "center",
    color: "#6b7280",
  },

  emptyIcon: {
    fontSize: "35px",
    marginBottom: "12px",
  },

  pagination: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginTop: "16px",
    padding: "14px 4px",
  },

  paginationInfo: {
    color: "#64748b",
    fontSize: "13px",
  },

  paginationControls: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    flexWrap: "wrap",
  },

  pageButton: {
    height: "36px",
    padding: "0 12px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    background: "#fff",
    color: "#374151",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "600",
  },

  pageButtonDisabled: {
    opacity: 0.45,
    cursor: "not-allowed",
  },

  pageNumber: {
    width: "36px",
    height: "36px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    background: "#fff",
    color: "#374151",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "600",
  },

  pageNumberActive: {
    borderColor: "#2563eb",
    background: "#2563eb",
    color: "#fff",
  },

  ellipsis: {
    width: "24px",
    textAlign: "center",
    color: "#94a3b8",
  },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.58)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    zIndex: 1000,
  },

  modal: {
    width: "100%",
    maxWidth: "1000px",
    maxHeight: "90vh",
    background: "#fff",
    borderRadius: "14px",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 24px 70px rgba(15, 23, 42, 0.28)",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: "20px 24px",
    borderBottom: "1px solid #e5e7eb",
    background: "#f8fafc",
  },

  modalTitle: {
    margin: "0 0 8px",
    color: "#0f172a",
  },

  closeButton: {
    width: "38px",
    height: "38px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#111827",
    cursor: "pointer",
    fontSize: "16px",
  },

  modalBody: {
    padding: "24px",
    overflowY: "auto",
  },

  infoSection: {
    marginBottom: "25px",
  },

  sectionTitle: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    margin: "0 0 15px",
    fontSize: "16px",
    color: "#0f172a",
  },

  passengerGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "15px",
    padding: "18px",
    background: "#f9fafb",
    borderRadius: "10px",
  },

  label: {
    display: "block",
    fontSize: "11px",
    color: "#6b7280",
    marginBottom: "5px",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },

  smallText: {
    display: "block",
    marginTop: "4px",
    color: "#6b7280",
    fontSize: "12px",
  },

  legCard: {
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    marginBottom: "18px",
    overflow: "hidden",
  },

  legHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    padding: "18px",
    background: "#f9fafb",
    borderBottom: "1px solid #e5e7eb",
  },

  legLabel: {
    fontSize: "11px",
    fontWeight: "800",
    color: "#2563eb",
    letterSpacing: "0.05em",
  },

  routeTitle: {
    margin: "6px 0 0",
    fontSize: "19px",
    color: "#0f172a",
  },

  legFare: {
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  legGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "15px",
    padding: "20px",
  },

  detail: {
    display: "flex",
    gap: "10px",
    alignItems: "flex-start",
  },

  seatRow: {
    display: "flex",
    gap: "15px",
    alignItems: "center",
    padding: "15px 20px",
    borderTop: "1px solid #e5e7eb",
  },

  seats: {
    display: "flex",
    flexWrap: "wrap",
    gap: "7px",
  },

  seat: {
    padding: "5px 9px",
    background: "#eff6ff",
    color: "#1d4ed8",
    borderRadius: "6px",
    fontSize: "12px",
    fontWeight: "700",
  },

  totalSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    padding: "20px",
    background: "#f9fafb",
    borderRadius: "10px",
  },

  totalBox: {
    textAlign: "right",
  },

  modalFooter: {
    padding: "15px 24px",
    borderTop: "1px solid #e5e7eb",
    textAlign: "right",
    background: "#fff",
  },

  closeFooterButton: {
    padding: "10px 20px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#111827",
    cursor: "pointer",
    fontWeight: "600",
  },
};

export default BookedManage;
