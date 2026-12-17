import React, { useEffect, useState } from "react";
import { FaPlus, FaEdit, FaTrash, FaTimes } from "react-icons/fa";

import styles from "./RoutesManage.module.css";

const API_URL = "http://localhost:5000/api";

export default function RoutesManage() {
  const [routes, setRoutes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);

  const [form, setForm] = useState({
    origin: "",
    destination: "",
  });

  const token = localStorage.getItem("token");

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/routes`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load routes.");
      }

      setRoutes(data);
    } catch (err) {
      console.error("Fetch routes error:", err);

      setError(err.message || "Failed to load routes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  const resetForm = () => {
    setForm({
      origin: "",
      destination: "",
    });

    setEditingRoute(null);
  };

  const openCreateModal = () => {
    setError("");
    setSuccess("");

    resetForm();
    setShowModal(true);
  };

  const openEditModal = (route) => {
    setError("");
    setSuccess("");

    setEditingRoute(route);

    setForm({
      origin: route.origin || "",
      destination: route.destination || "",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const url = editingRoute
        ? `${API_URL}/admin/routes/${editingRoute.route_id}`
        : `${API_URL}/admin/routes`;

      const method = editingRoute ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save route.");
      }

      setSuccess(
        editingRoute
          ? "Route updated successfully."
          : "Route created successfully.",
      );

      setShowModal(false);
      resetForm();

      await fetchRoutes();
    } catch (err) {
      console.error("Save route error:", err);

      setError(err.message || "Failed to save route.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (routeId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this route?",
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/admin/routes/${routeId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete route.");
      }

      setSuccess("Route deleted successfully.");

      await fetchRoutes();
    } catch (err) {
      console.error("Delete route error:", err);

      setError(err.message || "Failed to delete route.");
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h2>Routes</h2>

          <p>Manage the routes available in the BusRoute system.</p>
        </div>

        <button
          type="button"
          className={styles.addButton}
          onClick={openCreateModal}
        >
          <FaPlus />
          Add Route
        </button>
      </div>

      {error && <div className={styles.errorMessage}>{error}</div>}

      {success && <div className={styles.successMessage}>{success}</div>}

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h3>All Routes</h3>

            <p>{routes.length} route(s) found</p>
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyState}>Loading routes...</div>
        ) : routes.length === 0 ? (
          <div className={styles.emptyState}>No routes found.</div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Origin</th>
                  <th>Destination</th>
                  <th>Route</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {routes.map((route) => (
                  <tr key={route.route_id}>
                    <td>#{route.route_id}</td>

                    <td>
                      <strong>{route.origin}</strong>
                    </td>

                    <td>
                      <strong>{route.destination}</strong>
                    </td>

                    <td>
                      <span className={styles.routeDisplay}>
                        {route.origin}
                        <span className={styles.arrow}>→</span>
                        {route.destination}
                      </span>
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.editButton}
                          onClick={() => openEditModal(route)}
                          title="Edit route"
                        >
                          <FaEdit />
                        </button>

                        <button
                          type="button"
                          className={styles.deleteButton}
                          onClick={() => handleDelete(route.route_id)}
                          title="Delete route"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h3>{editingRoute ? "Edit Route" : "Add Route"}</h3>

                <p>
                  {editingRoute
                    ? "Update the route information."
                    : "Create a new bus route."}
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeModal}
                disabled={saving}
              >
                <FaTimes />
              </button>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label htmlFor="origin">Origin</label>

                <input
                  id="origin"
                  name="origin"
                  type="text"
                  placeholder="e.g. Kathmandu"
                  value={form.origin}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="destination">Destination</label>

                <input
                  id="destination"
                  name="destination"
                  type="text"
                  placeholder="e.g. Pokhara"
                  value={form.destination}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.preview}>
                <span>Route Preview</span>

                <strong>
                  {form.origin || "Origin"}
                  {" → "}
                  {form.destination || "Destination"}
                </strong>
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingRoute
                      ? "Update Route"
                      : "Create Route"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
