import React, { useEffect, useState } from "react";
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

function StopLocations() {
  const [locations, setLocations] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedRouteIds, setSelectedRouteIds] = useState([]);
  const [assigningLocation, setAssigningLocation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Stop Locations</h1>
          <p>Manage pickup locations and assign them to bus routes.</p>
        </div>
      </div>

      {message && <div className={styles.successMessage}>{message}</div>}

      {error && <div className={styles.errorMessage}>{error}</div>}

      <section className={styles.formCard}>
        <h2>{editingId ? "Update Location" : "Add New Location"}</h2>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <div className={styles.formGroup}>
              <label htmlFor="locationName">Location Name *</label>
              <input
                id="locationName"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Traffic Chowk"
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
                placeholder="e.g. Butwal"
                required
              />
            </div>

            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label htmlFor="locationAddress">Address</label>
              <input
                id="locationAddress"
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter the full address"
              />
            </div>
          </div>

          <div className={styles.formActions}>
            {editingId && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={resetForm}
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
          <h2>All Stop Locations</h2>
          <span>{locations.length} locations</span>
        </div>

        {loading ? (
          <p className={styles.infoText}>Loading locations...</p>
        ) : locations.length === 0 ? (
          <p className={styles.infoText}>
            No stop locations have been added yet.
          </p>
        ) : (
          <div className={styles.tableWrapper}>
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
                {locations.map((location) => {
                  const assignedRoutes = routes.filter((route) =>
                    (location.route_ids || [])
                      .map(Number)
                      .includes(Number(route.route_id)),
                  );

                  return (
                    <tr key={location.location_id}>
                      <td className={styles.locationName}>{location.name}</td>

                      <td>{location.city}</td>

                      <td>{location.address || "—"}</td>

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
                            location.active
                              ? styles.activeStatus
                              : styles.inactiveStatus
                          }
                        >
                          {location.active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={styles.assignButton}
                            disabled={!location.active}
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

                          {location.active && (
                            <button
                              type="button"
                              className={styles.deleteButton}
                              onClick={() => handleDelete(location)}
                            >
                              Delete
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
        )}
      </section>

      {assigningLocation && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Assign Routes</h2>
                <p>
                  Choose the routes where{" "}
                  <strong>{assigningLocation.name}</strong> will be available as
                  a pickup location.
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setAssigningLocation(null)}
              >
                ×
              </button>
            </div>

            <div className={styles.routeChoices}>
              {routes.length === 0 ? (
                <p>No routes are available. Create a route first.</p>
              ) : (
                routes.map((route) => (
                  <label className={styles.routeChoice} key={route.route_id}>
                    <input
                      type="checkbox"
                      checked={selectedRouteIds.includes(
                        Number(route.route_id),
                      )}
                      onChange={() => toggleRoute(Number(route.route_id))}
                    />

                    <span>{getRouteName(route)}</span>
                  </label>
                ))
              )}
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => setAssigningLocation(null)}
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
