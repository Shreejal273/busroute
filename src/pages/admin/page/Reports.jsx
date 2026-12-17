import React, { useEffect, useState } from "react";

import {
  FaChartLine,
  FaTicketAlt,
  FaMoneyBillWave,
  FaBus,
  FaRoute,
  FaUsers,
  FaCalendarAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaSyncAlt,
} from "react-icons/fa";

import styles from "./Reports.module.css";

const API_BASE_URL = "http://localhost:5000";

export default function Reports() {
  const getDefaultDates = () => {
    const today = new Date();

    const previousDate = new Date(today);
    previousDate.setDate(today.getDate() - 30);

    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };

    return {
      startDate: formatDate(previousDate),
      endDate: formatDate(today),
    };
  };

  const defaultDates = getDefaultDates();

  const [startDate, setStartDate] = useState(defaultDates.startDate);

  const [endDate, setEndDate] = useState(defaultDates.endDate);

  const [reports, setReports] = useState({
    overview: null,
    revenue: [],
    routes: [],
    buses: [],
  });

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);

  const getToken = () => {
    return localStorage.getItem("token");
  };

  const handleUnauthorized = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = "/login";
  };

  const fetchReport = async (endpoint) => {
    const token = getToken();

    if (!token) {
      handleUnauthorized();
      throw new Error("Authentication token is missing.");
    }

    const url =
      `${API_BASE_URL}${endpoint}` +
      `?startDate=${encodeURIComponent(startDate)}` +
      `&endDate=${encodeURIComponent(endDate)}`;

    console.log("Loading report:", url);

    const response = await fetch(url, {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    const responseText = await response.text();

    let data = null;

    try {
      data = responseText ? JSON.parse(responseText) : null;
    } catch {
      data = null;
    }

    console.log("Report response:", {
      endpoint,
      status: response.status,
      data,
      raw: responseText,
    });

    if (response.status === 401) {
      handleUnauthorized();

      throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
      const backendMessage =
        data?.message ||
        data?.error ||
        responseText ||
        `HTTP ${response.status}`;

      throw new Error(
        `${endpoint} failed (${response.status}): ${backendMessage}`,
      );
    }

    return data;
  };

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const [overview, revenue, routes, buses] = await Promise.all([
        fetchReport("/api/admin/reports/overview"),

        fetchReport("/api/admin/reports/revenue"),

        fetchReport("/api/admin/reports/routes"),

        fetchReport("/api/admin/reports/buses"),
      ]);

      setReports({
        overview: overview || {},
        revenue: Array.isArray(revenue)
          ? revenue
          : revenue?.data || revenue?.rows || [],

        routes: Array.isArray(routes)
          ? routes
          : routes?.data || routes?.rows || [],

        buses: Array.isArray(buses) ? buses : buses?.data || buses?.rows || [],
      });

      setLastUpdated(new Date());
    } catch (err) {
      console.error("Reports loading error:", err);

      setError(err?.message || "Failed to load report data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleApplyFilter = (event) => {
    event.preventDefault();

    if (!startDate || !endDate) {
      setError("Please select both start and end dates.");
      return;
    }

    if (startDate > endDate) {
      setError("Start date cannot be later than end date.");
      return;
    }

    loadReports();
  };

  const handleReset = () => {
    const dates = getDefaultDates();

    setStartDate(dates.startDate);
    setEndDate(dates.endDate);

    setTimeout(() => {
      loadReports();
    }, 0);
  };

  const formatCurrency = (value) => {
    const amount = Number(value) || 0;

    return `Rs. ${amount.toLocaleString("en-NP", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatNumber = (value) => {
    return (Number(value) || 0).toLocaleString("en-US");
  };

  const formatDate = (value) => {
    if (!value) {
      return "-";
    }

    const stringValue = String(value);

    if (stringValue.includes("T")) {
      return stringValue.split("T")[0].split("-").reverse().join("-");
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(stringValue)) {
      const [year, month, day] = stringValue.split("-");

      return `${day}-${month}-${year}`;
    }

    return stringValue;
  };

  const getOverviewValue = (...keys) => {
    const overview = reports.overview || {};

    for (const key of keys) {
      if (overview[key] !== undefined && overview[key] !== null) {
        return overview[key];
      }
    }

    return 0;
  };

  const totalBookings = getOverviewValue("total_bookings", "totalBookings");

  const confirmedBookings = getOverviewValue(
    "confirmed_bookings",
    "confirmedBookings",
  );

  const cancelledBookings = getOverviewValue(
    "cancelled_bookings",
    "cancelledBookings",
  );

  const pendingBookings = getOverviewValue(
    "pending_bookings",
    "pendingBookings",
  );

  const totalRevenue = getOverviewValue("total_revenue", "totalRevenue");

  const ticketsSold = getOverviewValue("tickets_sold", "ticketsSold");

  const customers = getOverviewValue(
    "customers",
    "distinct_customers",
    "distinctCustomers",
  );

  const averageBookingValue = getOverviewValue(
    "average_booking_value",
    "averageBookingValue",
  );

  const getRevenueDate = (item) => {
    return item.date || item.travel_date || item.booking_date || item.day || "";
  };

  const getRevenueAmount = (item) => {
    return Number(item.revenue ?? item.total_revenue ?? item.totalRevenue ?? 0);
  };

  const maxRevenue = Math.max(...reports.revenue.map(getRevenueAmount), 1);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner}>
            <FaSyncAlt />
          </div>

          <p>Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* HEADER */}

      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>BUSROUTE · ANALYTICS</span>

          <h1>Reports</h1>

          <p>Monitor bookings, revenue, routes, and bus performance.</p>
        </div>

        <div className={styles.headerIcon}>
          <FaChartLine />
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className={styles.error}>
          <FaTimesCircle />

          <div>
            <strong>Reports loading error</strong>

            <p>{error}</p>
          </div>

          <button type="button" onClick={loadReports}>
            <FaSyncAlt />
            Retry
          </button>
        </div>
      )}

      {/* FILTER */}

      <section className={styles.filterCard}>
        <div className={styles.filterHeader}>
          <div>
            <FaCalendarAlt />

            <div>
              <h2>Report Period</h2>

              <p>Select the period you want to analyze.</p>
            </div>
          </div>
        </div>

        <form className={styles.filters} onSubmit={handleApplyFilter}>
          <div className={styles.filterGroup}>
            <label htmlFor="startDate">Start Date</label>

            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="endDate">End Date</label>

            <input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>

          <button type="submit" className={styles.applyButton}>
            <FaChartLine />
            Apply Filter
          </button>

          <button
            type="button"
            className={styles.resetButton}
            onClick={handleReset}
          >
            Reset
          </button>
        </form>

        {lastUpdated && (
          <div className={styles.updated}>
            <FaClock />
            Last updated: {lastUpdated.toLocaleTimeString()}
          </div>
        )}
      </section>

      {/* MAIN STATISTICS */}

      <section className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaTicketAlt />
          </div>

          <div>
            <span>Total Bookings</span>

            <strong>{formatNumber(totalBookings)}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaCheckCircle />
          </div>

          <div>
            <span>Confirmed</span>

            <strong>{formatNumber(confirmedBookings)}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaMoneyBillWave />
          </div>

          <div>
            <span>Total Revenue</span>

            <strong>{formatCurrency(totalRevenue)}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaBus />
          </div>

          <div>
            <span>Tickets Sold</span>

            <strong>{formatNumber(ticketsSold)}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaTimesCircle />
          </div>

          <div>
            <span>Cancelled</span>

            <strong>{formatNumber(cancelledBookings)}</strong>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <FaUsers />
          </div>

          <div>
            <span>Customers</span>

            <strong>{formatNumber(customers)}</strong>
          </div>
        </div>
      </section>

      {/* SECONDARY STATISTICS */}

      <section className={styles.secondaryStats}>
        <div className={styles.secondaryCard}>
          <span>Average Booking Value</span>

          <strong>{formatCurrency(averageBookingValue)}</strong>
        </div>

        <div className={styles.secondaryCard}>
          <span>Pending Bookings</span>

          <strong>{formatNumber(pendingBookings)}</strong>
        </div>
      </section>

      {/* REVENUE */}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <FaMoneyBillWave />

            <div>
              <h2>Revenue Overview</h2>

              <p>Confirmed booking revenue by day.</p>
            </div>
          </div>
        </div>

        {reports.revenue.length === 0 ? (
          <div className={styles.empty}>
            No revenue data available for this period.
          </div>
        ) : (
          <div className={styles.revenueChart}>
            {reports.revenue.map((item, index) => {
              const amount = getRevenueAmount(item);

              const height = Math.max(
                (amount / maxRevenue) * 100,
                amount > 0 ? 4 : 0,
              );

              return (
                <div
                  className={styles.chartColumn}
                  key={item.date || item.travel_date || index}
                >
                  <div className={styles.chartValue}>
                    {formatCurrency(amount)}
                  </div>

                  <div className={styles.chartBarArea}>
                    <div
                      className={styles.chartBar}
                      style={{
                        height: `${height}%`,
                      }}
                    />
                  </div>

                  <div className={styles.chartLabel}>
                    {formatDate(getRevenueDate(item))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ROUTE PERFORMANCE */}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <FaRoute />

            <div>
              <h2>Route Performance</h2>

              <p>Booking and ticket performance by route.</p>
            </div>
          </div>
        </div>

        {reports.routes.length === 0 ? (
          <div className={styles.empty}>
            No route data available for this period.
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Bookings</th>
                  <th>Tickets</th>
                  <th>Revenue</th>
                </tr>
              </thead>

              <tbody>
                {reports.routes.map((route, index) => {
                  const origin = route.origin || route.from || "-";

                  const destination = route.destination || route.to || "-";

                  const bookings =
                    route.bookings ??
                    route.total_bookings ??
                    route.booking_count ??
                    0;

                  const tickets =
                    route.tickets_sold ??
                    route.tickets ??
                    route.seats_sold ??
                    0;

                  const revenue = route.revenue ?? route.total_revenue ?? 0;

                  return (
                    <tr key={route.route_id || route.routeId || index}>
                      <td>
                        <div className={styles.routeName}>
                          <strong>{origin}</strong>

                          <span>→</span>

                          <strong>{destination}</strong>
                        </div>
                      </td>

                      <td>{formatNumber(bookings)}</td>

                      <td>{formatNumber(tickets)}</td>

                      <td>
                        <strong>{formatCurrency(revenue)}</strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* BUS PERFORMANCE */}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <FaBus />

            <div>
              <h2>Bus Performance</h2>

              <p>Booking and occupancy performance by bus.</p>
            </div>
          </div>
        </div>

        {reports.buses.length === 0 ? (
          <div className={styles.empty}>
            No bus performance data available for this period.
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Bus</th>
                  <th>Type</th>
                  <th>Trips</th>
                  <th>Tickets</th>
                  <th>Revenue</th>
                  <th>Occupancy</th>
                </tr>
              </thead>

              <tbody>
                {reports.buses.map((bus, index) => {
                  const busNumber = bus.bus_number || bus.busNumber || "-";

                  const busType = bus.bus_type || bus.busType || "-";

                  const trips = bus.trips ?? bus.total_trips ?? 0;

                  const tickets = bus.tickets_sold ?? bus.tickets ?? 0;

                  const revenue = bus.revenue ?? bus.total_revenue ?? 0;

                  const occupancy = Math.min(
                    Math.max(
                      Number(bus.occupancy_rate ?? bus.occupancy ?? 0),
                      0,
                    ),
                    100,
                  );

                  return (
                    <tr key={bus.bus_id || bus.busId || index}>
                      <td>
                        <strong>{busNumber}</strong>
                      </td>

                      <td>{busType}</td>

                      <td>{formatNumber(trips)}</td>

                      <td>{formatNumber(tickets)}</td>

                      <td>
                        <strong>{formatCurrency(revenue)}</strong>
                      </td>

                      <td>
                        <div className={styles.occupancy}>
                          <div className={styles.occupancyHeader}>
                            <span>{occupancy.toFixed(1)}%</span>
                          </div>

                          <div className={styles.occupancyTrack}>
                            <div
                              className={styles.occupancyBar}
                              style={{
                                width: `${occupancy}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
