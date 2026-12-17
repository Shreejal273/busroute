import React, { useEffect, useState } from "react";
import { FaBus, FaPlus, FaEdit, FaTrash, FaTimes } from "react-icons/fa";

import Busescss from "./BusesManage.module.css";
import { useAuth } from "../../../context/AuthContext.jsx";

export default function BusesManage() {
  const { token } = useAuth();

  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingBus, setEditingBus] = useState(null);

  const [formData, setFormData] = useState({
    bus_number: "",
    operator_name: "",
    bus_type: "",
    total_seats: "",
    facilities: "",
  });

  const fetchBuses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("http://localhost:5000/api/admin/buses", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch buses.");
      }

      setBuses(data);
    } catch (error) {
      console.error("Fetch buses error:", error);
      setError(error.message || "Unable to load buses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchBuses();
    }
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingBus(null);

    setFormData({
      bus_number: "",
      operator_name: "",
      bus_type: "",
      total_seats: "",
      facilities: "",
    });

    setShowForm(true);
  };

  const openEditForm = (bus) => {
    setEditingBus(bus);

    setFormData({
      bus_number: bus.bus_number || "",
      operator_name: bus.operator_name || "",
      bus_type: bus.bus_type || "",
      total_seats: bus.total_seats || "",
      facilities: bus.facilities || "",
    });

    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingBus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      window.alert("Please login again.");
      return;
    }

    try {
      const url = editingBus
        ? `http://localhost:5000/api/admin/buses/${editingBus.bus_id}`
        : "http://localhost:5000/api/admin/buses";

      const method = editingBus ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bus_number: formData.bus_number.trim(),
          operator_name: formData.operator_name.trim(),
          bus_type: formData.bus_type.trim(),
          total_seats: Number(formData.total_seats),
          facilities: formData.facilities.trim(),
        }),
      });

      const text = await response.text();

      let data;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          `Server returned an invalid response. Status: ${response.status}`,
        );
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to save bus.");
      }

      await fetchBuses();

      closeForm();

      window.alert(
        editingBus ? "Bus updated successfully." : "Bus added successfully.",
      );
    } catch (error) {
      console.error("Save bus error:", error);

      window.alert(error.message || "Unable to save bus.");
    }
  };

  const handleDelete = async (busId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this bus?",
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/admin/buses/${busId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const text = await response.text();

      let data;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          `Server returned an invalid response. Status: ${response.status}`,
        );
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete bus.");
      }

      await fetchBuses();

      window.alert("Bus deleted successfully.");
    } catch (error) {
      console.error("Delete bus error:", error);

      window.alert(error.message || "Unable to delete bus.");
    }
  };

  return (
    <div className={Busescss.page}>
      <div className={Busescss.topBar}>
        <div>
          <span>BUSROUTE · ADMIN</span>

          <h2>Bus Management</h2>

          <p>Add, edit, and manage buses registered in BusRoute.</p>
        </div>

        <button
          type="button"
          className={Busescss.addButton}
          onClick={openAddForm}
        >
          <FaPlus />
          Add Bus
        </button>
      </div>

      {showForm && (
        <div className={Busescss.formCard}>
          <div className={Busescss.formHeader}>
            <div>
              <h3>{editingBus ? "Edit Bus" : "Add New Bus"}</h3>

              <p>Enter the bus information below.</p>
            </div>

            <button
              type="button"
              className={Busescss.closeButton}
              onClick={closeForm}
            >
              <FaTimes />
            </button>
          </div>

          <form className={Busescss.form} onSubmit={handleSubmit}>
            <div className={Busescss.formGrid}>
              <div className={Busescss.inputGroup}>
                <label>Bus Number</label>

                <input
                  type="text"
                  name="bus_number"
                  value={formData.bus_number}
                  onChange={handleChange}
                  placeholder="BA-01-001-KHA"
                  required
                />
              </div>

              <div className={Busescss.inputGroup}>
                <label>Operator Name</label>

                <input
                  type="text"
                  name="operator_name"
                  value={formData.operator_name}
                  onChange={handleChange}
                  placeholder="Bus operator"
                  required
                />
              </div>

              <div className={Busescss.inputGroup}>
                <label>Bus Type</label>

                <select
                  name="bus_type"
                  value={formData.bus_type}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select bus type</option>

                  <option value="Deluxe">Deluxe</option>

                  <option value="Tourist">Tourist</option>

                  <option value="Hiace">Hiace</option>

                  <option value="Local">Local</option>

                  <option value="Micro">Micro</option>
                </select>
              </div>

              <div className={Busescss.inputGroup}>
                <label>Total Seats</label>

                <input
                  type="number"
                  name="total_seats"
                  value={formData.total_seats}
                  onChange={handleChange}
                  min="1"
                  max="100"
                  placeholder="35"
                  required
                />
              </div>

              <div className={`${Busescss.inputGroup} ${Busescss.fullWidth}`}>
                <label>Facilities</label>

                <input
                  type="text"
                  name="facilities"
                  value={formData.facilities}
                  onChange={handleChange}
                  placeholder="AC, WiFi, Charging"
                />
              </div>
            </div>

            <div className={Busescss.formActions}>
              <button
                type="button"
                className={Busescss.cancelButton}
                onClick={closeForm}
              >
                Cancel
              </button>

              <button type="submit" className={Busescss.saveButton}>
                {editingBus ? "Update Bus" : "Add Bus"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className={Busescss.tableCard}>
        <div className={Busescss.tableHeader}>
          <div>
            <h3>Registered Buses</h3>

            <span>
              {buses.length} bus
              {buses.length !== 1 ? "es" : ""}
            </span>
          </div>
        </div>

        {loading && <div className={Busescss.message}>Loading buses...</div>}

        {!loading && error && <div className={Busescss.error}>{error}</div>}

        {!loading && !error && buses.length === 0 && (
          <div className={Busescss.empty}>
            <FaBus />

            <h3>No buses found</h3>

            <p>Add your first bus to the system.</p>
          </div>
        )}

        {!loading && !error && buses.length > 0 && (
          <div className={Busescss.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th>Bus</th>
                  <th>Operator</th>
                  <th>Type</th>
                  <th>Seats</th>
                  <th>Facilities</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {buses.map((bus) => (
                  <tr key={bus.bus_id}>
                    <td>
                      <div className={Busescss.busName}>
                        <div className={Busescss.busIcon}>
                          <FaBus />
                        </div>

                        <strong>{bus.bus_number}</strong>
                      </div>
                    </td>

                    <td>{bus.operator_name}</td>

                    <td>
                      <span className={Busescss.typeBadge}>{bus.bus_type}</span>
                    </td>

                    <td>{bus.total_seats}</td>

                    <td>{bus.facilities || "—"}</td>

                    <td>
                      <div className={Busescss.actions}>
                        <button
                          type="button"
                          className={Busescss.editButton}
                          onClick={() => openEditForm(bus)}
                        >
                          <FaEdit />
                          Edit
                        </button>

                        <button
                          type="button"
                          className={Busescss.deleteButton}
                          onClick={() => handleDelete(bus.bus_id)}
                        >
                          <FaTrash />
                          Delete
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
    </div>
  );
}
