import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "./StopLocations.module.css";

const API_URL = "http://localhost:5000/api";

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  localStorage.getItem("accessToken");

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

const emptyForm = {
  name: "",
  address: "",
  city: "",
};

function isLocationActive(location) {
  return (
    location.active === true ||
    location.active === 1 ||
    location.active === "1" ||
    location.active === "true"
  );
}

function StopLocations() {
  const [locations, setLocations] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedRouteIds, setSelectedRouteIds] = useState([]);
  const [assigningLocation, setAssigningLocation] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [routeSearch, setRouteSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const tableWrapperRef = useRef(null);
  const floatingScrollRef = useRef(null);
  const floatingScrollContentRef = useRef(null);

  const request = async (url, options = {}) => {
    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        ...getHeaders(),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [locationData, routeData] = await Promise.all([
        request("/stop-locations/admin"),
        request("/admin/routes"),
      ]);

      setLocations(
        Array.isArray(locationData)
          ? locationData
          : locationData.locations || [],
      );

      setRoutes(Array.isArray(routeData) ? routeData : routeData.routes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const cities = useMemo(() => {
    return [
      ...new Set(
        locations
          .map((location) => (location.city || "").trim())
          .filter(Boolean),
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [locations]);

  const filteredLocations = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return locations.filter((location) => {
      const matchesSearch =
        !search ||
        (location.name || "").toLowerCase().includes(search) ||
        (location.address || "").toLowerCase().includes(search) ||
        (location.city || "").toLowerCase().includes(search);

      const matchesCity =
        selectedCity === "all" || (location.city || "").trim() === selectedCity;

      const active = isLocationActive(location);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && active) ||
        (statusFilter === "inactive" && !active);

      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [locations, searchTerm, selectedCity, statusFilter]);

  const filteredRoutes = useMemo(() => {
    const search = routeSearch.trim().toLowerCase();

    return routes.filter((route) => {
      const routeName =
        `${route.origin || ""} ${route.destination || ""}`.toLowerCase();

      return routeName.includes(search);
    });
  }, [routes, routeSearch]);

  useEffect(() => {
    if (loading || filteredLocations.length === 0) return;

    const tableWrapper = tableWrapperRef.current;
    const floatingScroll = floatingScrollRef.current;
    const floatingContent = floatingScrollContentRef.current;

    if (!tableWrapper || !floatingScroll || !floatingContent) return;

    let syncingFromTable = false;
    let syncingFromFloating = false;

    const updateFloatingScrollbar = () => {
      const rect = tableWrapper.getBoundingClientRect();

      const hasHorizontalOverflow =
        tableWrapper.scrollWidth > tableWrapper.clientWidth + 1;

      const isVisible =
        rect.bottom > 0 &&
        rect.top < window.innerHeight &&
        rect.right > 0 &&
        rect.left < window.innerWidth;

      floatingContent.style.width = `${tableWrapper.scrollWidth}px`;

      floatingScroll.style.left = `${Math.max(0, rect.left)}px`;

      floatingScroll.style.width = `${Math.max(
        0,
        Math.min(rect.right, window.innerWidth) - Math.max(0, rect.left),
      )}px`;

      floatingScroll.style.display =
        hasHorizontalOverflow && isVisible ? "block" : "none";

      if (!hasHorizontalOverflow) {
        floatingScroll.scrollLeft = 0;
        tableWrapper.scrollLeft = 0;
      }
    };

    const handleTableScroll = () => {
      if (syncingFromFloating) return;

      syncingFromTable = true;
      floatingScroll.scrollLeft = tableWrapper.scrollLeft;
      syncingFromTable = false;
    };

    const handleFloatingScroll = () => {
      if (syncingFromTable) return;

      syncingFromFloating = true;
      tableWrapper.scrollLeft = floatingScroll.scrollLeft;
      syncingFromFloating = false;
    };

    const handleWindowChange = () => {
      updateFloatingScrollbar();
    };

    tableWrapper.addEventListener("scroll", handleTableScroll);
    floatingScroll.addEventListener("scroll", handleFloatingScroll);

    window.addEventListener("scroll", handleWindowChange, true);
    window.addEventListener("resize", handleWindowChange);

    const resizeObserver = new ResizeObserver(() => {
      updateFloatingScrollbar();
    });

    resizeObserver.observe(tableWrapper);

    updateFloatingScrollbar();

    return () => {
      tableWrapper.removeEventListener("scroll", handleTableScroll);
      floatingScroll.removeEventListener("scroll", handleFloatingScroll);

      window.removeEventListener("scroll", handleWindowChange, true);
      window.removeEventListener("resize", handleWindowChange);

      resizeObserver.disconnect();
    };
  }, [loading, filteredLocations.length]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const url = editingId
        ? `/stop-locations/${editingId}`
        : "/stop-locations";

      const method = editingId ? "PUT" : "POST";

      await request(url, {
        method,
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          city: form.city.trim(),
          address: form.address.trim(),
          active: true,
        }),
      });

      setMessage(
        editingId
          ? "Location updated successfully."
          : "Location added successfully.",
      );

      resetForm();
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (location) => {
    setEditingId(location.location_id);

    setForm({
      name: location.name || "",
      address: location.address || "",
      city: location.city || "",
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (location) => {
    const confirmed = window.confirm(
      `Deactivate "${location.name}"? It will no longer be available as a pickup location.`,
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await request(`/stop-locations/${location.location_id}`, {
        method: "DELETE",
      });

      setMessage("Location deactivated successfully.");

      if (editingId === location.location_id) {
        resetForm();
      }

      if (assigningLocation?.location_id === location.location_id) {
        setAssigningLocation(null);
      }

      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openRouteAssignment = (location) => {
    setAssigningLocation(location);
    setSelectedRouteIds((location.route_ids || []).map(Number));
    setRouteSearch("");
    setError("");
    setMessage("");
  };

  const toggleRoute = (routeId) => {
    setSelectedRouteIds((previous) =>
      previous.includes(routeId)
        ? previous.filter((id) => id !== routeId)
        : [...previous, routeId],
    );
  };

  const saveRouteAssignment = async () => {
    if (!assigningLocation) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await request(`/stop-locations/${assigningLocation.location_id}/routes`, {
        method: "PUT",
        body: JSON.stringify({
          routeIds: selectedRouteIds,
        }),
      });

      setMessage("Route assignments saved successfully.");
      setAssigningLocation(null);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getRouteName = (route) =>
    `${route.origin || "Unknown"} → ${route.destination || "Unknown"}`;

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCity("all");
    setStatusFilter("all");
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Stop Locations</h1>
        </div>
      </div>

      {message && <div className={styles.successMessage}>{message}</div>}

      {error && <div className={styles.errorMessage}>{error}</div>}

      <section className={styles.formCard}>
        <div className={styles.cardHeading}>
          <div>
            <h2>{editingId ? "Update Location" : "Add New Location"}</h2>
            <p>
              {editingId
                ? "Update the location details below."
                : "Add a pickup or drop-off location to your system."}
            </p>
          </div>
          <span className={styles.headingIcon}>+</span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <div className={styles.formGroup}>
              <label htmlFor="locationName">Location Name *</label>
              <input
                id="locationName"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Kalanki Bus Stop"
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="locationCity">City *</label>
              <input
                id="locationCity"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="e.g. Kathmandu"
                required
              />
            </div>

            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label htmlFor="locationAddress">Full Address</label>
              <input
                id="locationAddress"
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter the full street address or nearby landmark"
              />
            </div>
          </div>

          <div className={styles.formActions}>
            {editingId && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className={styles.saveButton}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Location"
                  : "Add Location"}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.listCard}>
        <div className={styles.listHeader}>
          <div>
            <h2>All Stop Locations</h2>
            <p>Search, filter, and manage your saved locations.</p>
          </div>

          <span className={styles.locationCount}>
            {filteredLocations.length} of {locations.length} locations
          </span>
        </div>

        <div className={styles.filterPanel}>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>⌕</span>
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by location, city, or address..."
              aria-label="Search stop locations"
            />

            {searchTerm && (
              <button
                type="button"
                className={styles.clearSearch}
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className={styles.filterControls}>
            <div className={styles.cityFilter}>
              <label htmlFor="cityFilter">City</label>
              <select
                id="cityFilter"
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
              >
                <option value="all">All Cities</option>
                {cities.map((city) => (
                  <option value={city} key={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.statusFilter}>
              <label htmlFor="statusFilter">Status</label>
              <select
                id="statusFilter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <button
              type="button"
              className={styles.resetFilterButton}
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyState}>
            <div className={styles.loadingSpinner}></div>
            <p>Loading locations...</p>
          </div>
        ) : locations.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>⌖</span>
            <h3>No locations added yet</h3>
            <p>Add your first stop location using the form above.</p>
          </div>
        ) : filteredLocations.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>⌕</span>
            <h3>No matching locations</h3>
            <p>Try changing your search or filters.</p>
            <button
              type="button"
              className={styles.resetEmptyButton}
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className={styles.tableWrapper} ref={tableWrapperRef}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>City</th>
                    <th>Address</th>
                    <th>Assigned Routes</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLocations.map((location) => {
                    const assignedRoutes = routes.filter((route) =>
                      (location.route_ids || [])
                        .map(Number)
                        .includes(Number(route.route_id)),
                    );

                    const active = isLocationActive(location);

                    return (
                      <tr key={location.location_id}>
                        <td>
                          <div className={styles.locationCell}>
                            <span className={styles.locationMarker}>⌖</span>
                            <span className={styles.locationName}>
                              {location.name}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className={styles.cityTag}>
                            {location.city || "City not set"}
                          </span>
                        </td>

                        <td className={styles.addressCell}>
                          {location.address || "—"}
                        </td>

                        <td>
                          <div className={styles.routeTags}>
                            {assignedRoutes.length > 0 ? (
                              assignedRoutes.map((route) => (
                                <span
                                  className={styles.routeTag}
                                  key={route.route_id}
                                >
                                  {getRouteName(route)}
                                </span>
                              ))
                            ) : (
                              <span className={styles.noRoutes}>
                                Not assigned
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <span
                            className={
                              active
                                ? styles.activeStatus
                                : styles.inactiveStatus
                            }
                          >
                            <span className={styles.statusDot}></span>
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className={styles.actions}>
                            <button
                              type="button"
                              className={styles.assignButton}
                              disabled={!active}
                              onClick={() => openRouteAssignment(location)}
                            >
                              Assign Routes
                            </button>

                            <button
                              type="button"
                              className={styles.editButton}
                              onClick={() => handleEdit(location)}
                            >
                              Edit
                            </button>

                            {active && (
                              <button
                                type="button"
                                className={styles.deleteButton}
                                onClick={() => handleDelete(location)}
                              >
                                Deactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              ref={floatingScrollRef}
              className={styles.floatingHorizontalScroll}
              aria-label="Stop locations table horizontal scrollbar"
            >
              <div
                ref={floatingScrollContentRef}
                className={styles.floatingHorizontalScrollContent}
              />
            </div>
          </>
        )}
      </section>

      {assigningLocation && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAssigningLocation(null);
            }
          }}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="assignRoutesTitle"
          >
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.modalEyebrow}>LOCATION ROUTES</span>
                <h2 id="assignRoutesTitle">Assign Routes</h2>
                <p>
                  Choose the routes where this location should be available.
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setAssigningLocation(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <div className={styles.assignmentLocation}>
              <span className={styles.locationMarker}>⌖</span>
              <div>
                <strong>{assigningLocation.name}</strong>
                <span>{assigningLocation.city || "City not set"}</span>
              </div>
            </div>

            <div className={styles.routeSearchBox}>
              <span>⌕</span>
              <input
                type="text"
                value={routeSearch}
                onChange={(event) => setRouteSearch(event.target.value)}
                placeholder="Search routes..."
                aria-label="Search routes"
              />
            </div>

            <div className={styles.selectionSummary}>
              <span>Available routes</span>
              <strong>{selectedRouteIds.length} selected</strong>
            </div>

            <div className={styles.routeChoices}>
              {routes.length === 0 ? (
                <p className={styles.noRouteMessage}>
                  No routes are available. Create a route first.
                </p>
              ) : filteredRoutes.length === 0 ? (
                <p className={styles.noRouteMessage}>
                  No routes match your search.
                </p>
              ) : (
                filteredRoutes.map((route) => (
                  <label className={styles.routeChoice} key={route.route_id}>
                    <input
                      type="checkbox"
                      checked={selectedRouteIds.includes(
                        Number(route.route_id),
                      )}
                      onChange={() => toggleRoute(Number(route.route_id))}
                    />

                    <span className={styles.routeChoiceText}>
                      {getRouteName(route)}
                    </span>
                  </label>
                ))
              )}
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => setAssigningLocation(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className={styles.saveButton}
                disabled={saving}
                onClick={saveRouteAssignment}
              >
                {saving ? "Saving..." : "Save Route Assignments"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StopLocations;
