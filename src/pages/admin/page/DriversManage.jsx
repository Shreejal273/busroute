import React, { useEffect, useMemo, useState } from "react";
import {
  FaSearch,
  FaUserTie,
  FaIdCard,
  FaPhone,
  FaEnvelope,
  FaPlus,
  FaTimes,
  FaCalendarAlt,
  FaCheckCircle,
} from "react-icons/fa";

const API_URL = "http://localhost:5000/api";

const emptyForm = {
  first_name: "",
  last_name: "",
  username: "",
  email: "",
  mobile: "",
  password: "",
  license_number: "",
  license_expiry: "",
};

function DriversManage() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/admin/drivers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch drivers.");
      }

      setDrivers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Fetch drivers error:", error);
      setError(error.message || "Failed to fetch drivers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const filteredDrivers = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return drivers.filter((driver) => {
      const fullName = `${driver.first_name || ""} ${driver.last_name || ""}`
        .trim()
        .toLowerCase();

      const username = String(driver.username || "").toLowerCase();
      const mobile = String(driver.mobile || "").toLowerCase();
      const license = String(driver.license_number || "").toLowerCase();

      const matchesSearch =
        !searchValue ||
        fullName.includes(searchValue) ||
        username.includes(searchValue) ||
        mobile.includes(searchValue) ||
        license.includes(searchValue);

      const status = String(driver.employment_status || "").toLowerCase();

      const matchesStatus = statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [drivers, search, statusFilter]);

  const activeCount = drivers.filter(
    (driver) =>
      String(driver.employment_status || "").toLowerCase() === "active",
  ).length;

  const inactiveCount = drivers.filter(
    (driver) =>
      String(driver.employment_status || "").toLowerCase() !== "active",
  ).length;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const resetForm = () => {
    setForm(emptyForm);
  };

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    resetForm();
    setError("");
  };

  const handleCreateDriver = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/admin/drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create driver.");
      }

      setSuccess("Driver created successfully.");
      setShowModal(false);
      resetForm();

      await fetchDrivers();
    } catch (error) {
      console.error("Create driver error:", error);
      setError(error.message || "Failed to create driver.");
    } finally {
      setSaving(false);
    }
  };

  const getFullName = (driver) => {
    const name = `${driver.first_name || ""} ${driver.last_name || ""}`.trim();

    return name || "Unnamed Driver";
  };

  const getInitials = (driver) => {
    const first = driver.first_name?.charAt(0)?.toUpperCase() || "";
    const last = driver.last_name?.charAt(0)?.toUpperCase() || "";

    return (
      `${first}${last}` || driver.username?.charAt(0)?.toUpperCase() || "D"
    );
  };

  const formatDate = (value) => {
    if (!value) {
      return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString();
  };

  return (
    <div
      style={{
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "20px",
          marginBottom: "24px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "28px",
              fontWeight: 700,
              color: "#111827",
            }}
          >
            Drivers
          </h2>

          <p
            style={{
              margin: "6px 0 0",
              color: "#6b7280",
            }}
          >
            Manage driver accounts and driver license information.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
          }}
        >
          <button
            type="button"
            onClick={fetchDrivers}
            style={{
              border: "1px solid #d1d5db",
              background: "#ffffff",
              color: "#374151",
              padding: "10px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setError("");
              setSuccess("");
              resetForm();
              setShowModal(true);
            }}
            style={{
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <FaPlus />
            Add Driver
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaUserTie />
          </div>

          <div>
            <div style={statLabelStyle}>Total Drivers</div>
            <div style={statValueStyle}>{drivers.length}</div>
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaCheckCircle />
          </div>

          <div>
            <div style={statLabelStyle}>Active Drivers</div>
            <div style={statValueStyle}>{activeCount}</div>
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaUserTie />
          </div>

          <div>
            <div style={statLabelStyle}>Inactive Drivers</div>
            <div style={statValueStyle}>{inactiveCount}</div>
          </div>
        </div>
      </div>

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          padding: "18px",
          marginBottom: "20px",
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            position: "relative",
            flex: "1 1 300px",
          }}
        >
          <FaSearch
            style={{
              position: "absolute",
              left: "14px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "#9ca3af",
            }}
          />

          <input
            type="text"
            placeholder="Search name, username, mobile or license..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "11px 14px 11px 40px",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
              outline: "none",
              fontSize: "14px",
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          style={{
            minWidth: "160px",
            padding: "11px 14px",
            border: "1px solid #d1d5db",
            borderRadius: "8px",
            background: "#ffffff",
            fontSize: "14px",
            cursor: "pointer",
          }}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {error && (
        <div
          style={{
            background: "#fef2f2",
            color: "#b91c1c",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            padding: "14px 16px",
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            background: "#f0fdf4",
            color: "#166534",
            border: "1px solid #bbf7d0",
            borderRadius: "8px",
            padding: "14px 16px",
            marginBottom: "20px",
          }}
        >
          {success}
        </div>
      )}

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div
            style={{
              padding: "50px 20px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            Loading drivers...
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div
            style={{
              padding: "50px 20px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            No drivers found.
          </div>
        ) : (
          <div
            style={{
              overflowX: "auto",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "950px",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#f9fafb",
                    borderBottom: "1px solid #e5e7eb",
                  }}
                >
                  <th style={thStyle}>Driver</th>
                  <th style={thStyle}>Username</th>
                  <th style={thStyle}>Mobile</th>
                  <th style={thStyle}>License</th>
                  <th style={thStyle}>Expiry</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Created</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.map((driver) => (
                  <tr
                    key={driver.user_id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                    }}
                  >
                    <td style={tdStyle}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            background: "#eff6ff",
                            color: "#2563eb",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(driver)}
                        </div>

                        <div>
                          <div
                            style={{
                              fontWeight: 600,
                              color: "#111827",
                            }}
                          >
                            {getFullName(driver)}
                          </div>

                          <div
                            style={{
                              fontSize: "13px",
                              color: "#6b7280",
                            }}
                          >
                            ID #{driver.user_id}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td style={tdStyle}>{driver.username || "—"}</td>

                    <td style={tdStyle}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <FaPhone
                          style={{
                            color: "#6b7280",
                            fontSize: "13px",
                          }}
                        />
                        {driver.mobile || "—"}
                      </div>
                    </td>

                    <td style={tdStyle}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <FaIdCard
                          style={{
                            color: "#6b7280",
                            fontSize: "13px",
                          }}
                        />
                        {driver.license_number || "—"}
                      </div>
                    </td>

                    <td style={tdStyle}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <FaCalendarAlt
                          style={{
                            color: "#6b7280",
                            fontSize: "13px",
                          }}
                        />
                        {formatDate(driver.license_expiry)}
                      </div>
                    </td>

                    <td style={tdStyle}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "5px 10px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: 700,
                          background:
                            driver.employment_status === "active"
                              ? "#dcfce7"
                              : "#f3f4f6",
                          color:
                            driver.employment_status === "active"
                              ? "#166534"
                              : "#4b5563",
                        }}
                      >
                        {driver.employment_status || "unknown"}
                      </span>
                    </td>

                    <td style={tdStyle}>{formatDate(driver.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "720px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#ffffff",
              borderRadius: "14px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.18)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "20px 24px",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    color: "#111827",
                    fontSize: "22px",
                  }}
                >
                  Add Driver
                </h3>

                <p
                  style={{
                    margin: "6px 0 0",
                    color: "#6b7280",
                    fontSize: "14px",
                  }}
                >
                  Create a driver login account and profile.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#6b7280",
                  cursor: saving ? "not-allowed" : "pointer",
                  fontSize: "18px",
                }}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleCreateDriver}>
              <div
                style={{
                  padding: "24px",
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "18px",
                }}
              >
                <div>
                  <label style={labelStyle}>First Name</label>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Last Name</label>
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Username</label>
                  <input
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Mobile</label>
                  <input
                    name="mobile"
                    value={form.mobile}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Email</label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Password</label>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    style={inputStyle}
                    minLength={6}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>License Number</label>
                  <input
                    name="license_number"
                    value={form.license_number}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>License Expiry</label>
                  <input
                    name="license_expiry"
                    type="date"
                    value={form.license_expiry}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  padding: "18px 24px",
                  borderTop: "1px solid #e5e7eb",
                }}
              >
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  style={{
                    border: "1px solid #d1d5db",
                    background: "#ffffff",
                    color: "#374151",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontWeight: 600,
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    border: "none",
                    background: "#2563eb",
                    color: "#ffffff",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontWeight: 600,
                  }}
                >
                  {saving ? "Creating..." : "Create Driver"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const statCardStyle = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "12px",
  padding: "18px",
  display: "flex",
  alignItems: "center",
  gap: "14px",
};

const statIconStyle = {
  width: "42px",
  height: "42px",
  borderRadius: "10px",
  background: "#eff6ff",
  color: "#2563eb",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const statLabelStyle = {
  fontSize: "13px",
  color: "#6b7280",
  marginBottom: "4px",
};

const statValueStyle = {
  fontSize: "24px",
  fontWeight: 700,
  color: "#111827",
};

const thStyle = {
  textAlign: "left",
  padding: "14px 16px",
  fontSize: "12px",
  fontWeight: 700,
  color: "#6b7280",
  textTransform: "uppercase",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "15px 16px",
  fontSize: "14px",
  color: "#374151",
  whiteSpace: "nowrap",
};

const labelStyle = {
  display: "block",
  marginBottom: "7px",
  fontSize: "13px",
  fontWeight: 600,
  color: "#374151",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  outline: "none",
  fontSize: "14px",
};

export default DriversManage;
