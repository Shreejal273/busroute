import React, { useEffect, useMemo, useState } from "react";
import {
  FaSearch,
  FaUserTie,
  FaIdCard,
  FaPhone,
  FaPlus,
  FaTimes,
  FaCalendarAlt,
  FaCheckCircle,
  FaEye,
  FaEyeSlash,
  FaEdit,
  FaBan,
  FaPowerOff,
} from "react-icons/fa";

const API_URL = "http://localhost:5000/api";

const NEPAL_LICENSE_PATTERN = /^[0-9]{2}-[0-9]{2}-[0-9]{8}$/;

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

const getDriverStatus = (driver) =>
  String(
    driver.account_status || driver.employment_status || "active",
  ).toLowerCase();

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
  const [showPassword, setShowPassword] = useState(false);

  const [selectedDriver, setSelectedDriver] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const [editingDriver, setEditingDriver] = useState(null);
  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    mobile: "",
    license_number: "",
    license_expiry: "",
  });

  const token = localStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
  });

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/drivers`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch drivers.");
      }

      setDrivers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch drivers error:", err);
      setError(err.message || "Failed to fetch drivers.");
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
      const email = String(driver.email || "").toLowerCase();
      const license = String(driver.license_number || "").toLowerCase();

      const matchesSearch =
        !searchValue ||
        fullName.includes(searchValue) ||
        username.includes(searchValue) ||
        mobile.includes(searchValue) ||
        email.includes(searchValue) ||
        license.includes(searchValue);

      const status = getDriverStatus(driver);

      const matchesStatus = statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [drivers, search, statusFilter]);

  const activeCount = drivers.filter(
    (driver) => getDriverStatus(driver) === "active",
  ).length;

  const inactiveCount = drivers.filter(
    (driver) => getDriverStatus(driver) !== "active",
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

  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
  };

  const resetForm = () => {
    setForm(emptyForm);
    setShowPassword(false);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
    setError("");
  };

  const handleCreateDriver = async (event) => {
    event.preventDefault();

    const licenseNumber = form.license_number.trim();

    if (!NEPAL_LICENSE_PATTERN.test(licenseNumber)) {
      setError(
        "Invalid Nepal smart-card license number. Enter it in this format: XX-XX-XXXXXXXX.",
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/admin/drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders(),
        },
        body: JSON.stringify({
          ...form,
          license_number: licenseNumber,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create driver.");
      }

      setSuccess("Driver created successfully.");
      setShowModal(false);
      resetForm();

      await fetchDrivers();
    } catch (err) {
      console.error("Create driver error:", err);
      setError(err.message || "Failed to create driver.");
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
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString();
  };

  const getDateInputValue = (value) => {
    if (!value) return "";

    if (typeof value === "string") {
      return value.slice(0, 10);
    }

    return "";
  };

  const openDetails = (driver) => {
    setSelectedDriver(driver);
    setShowDetails(true);
    setError("");
  };

  const closeDetails = () => {
    if (saving) return;

    setShowDetails(false);
    setSelectedDriver(null);
    setError("");
  };

  const openEdit = (driver) => {
    setEditingDriver(driver);

    setEditForm({
      first_name: driver.first_name || "",
      last_name: driver.last_name || "",
      username: driver.username || "",
      email: driver.email || "",
      mobile: driver.mobile || "",
      license_number: driver.license_number || "",
      license_expiry: getDateInputValue(driver.license_expiry),
    });

    setShowDetails(false);
    setError("");
    setSuccess("");
  };

  const closeEdit = () => {
    if (saving) return;

    setEditingDriver(null);
    setError("");
  };

  const handleUpdateDriver = async (event) => {
    event.preventDefault();

    if (!editingDriver) return;

    const licenseNumber = editForm.license_number.trim();

    if (!NEPAL_LICENSE_PATTERN.test(licenseNumber)) {
      setError(
        "Invalid Nepal smart-card license number. Enter it in this format: XX-XX-XXXXXXXX.",
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/drivers/${editingDriver.user_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...getHeaders(),
          },
          body: JSON.stringify({
            ...editForm,
            license_number: licenseNumber,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update driver.");
      }

      setEditingDriver(null);
      setSuccess("Driver information updated successfully.");

      await fetchDrivers();
    } catch (err) {
      console.error("Update driver error:", err);
      setError(err.message || "Failed to update driver.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (driver) => {
    const currentStatus = getDriverStatus(driver);
    const newStatus = currentStatus === "active" ? "inactive" : "active";

    const action = newStatus === "inactive" ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${getFullName(driver)}?`,
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/drivers/${driver.user_id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...getHeaders(),
          },
          body: JSON.stringify({
            account_status: newStatus,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to ${action} driver.`);
      }

      setSuccess(data.message || `Driver ${action}d successfully.`);

      setShowDetails(false);
      setSelectedDriver(null);

      await fetchDrivers();
    } catch (err) {
      console.error("Driver status update error:", err);
      setError(err.message || "Failed to update driver status.");
    } finally {
      setSaving(false);
    }
  };

  const openCreateModal = () => {
    setError("");
    setSuccess("");
    resetForm();
    setShowModal(true);
  };

  return (
    <div style={{ width: "100%" }}>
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

          <p style={{ margin: "6px 0 0", color: "#6b7280" }}>
            Manage driver accounts and driver license information.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            onClick={fetchDrivers}
            disabled={loading || saving}
            style={secondaryButtonStyle}
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            style={primaryButtonStyle}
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
            placeholder="Search name, username, email, mobile or license..."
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

      {!showModal && !editingDriver && error && (
        <div style={errorMessageStyle}>{error}</div>
      )}

      {success && <div style={successMessageStyle}>{success}</div>}

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div style={emptyStateStyle}>Loading drivers...</div>
        ) : filteredDrivers.length === 0 ? (
          <div style={emptyStateStyle}>No drivers found.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "1100px",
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
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.map((driver) => {
                  const status = getDriverStatus(driver);
                  const isActive = status === "active";

                  return (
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
                          <FaPhone style={smallIconStyle} />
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
                          <FaIdCard style={smallIconStyle} />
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
                          <FaCalendarAlt style={smallIconStyle} />
                          {formatDate(driver.license_expiry)}
                        </div>
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            ...statusBadgeStyle,
                            background: isActive ? "#dcfce7" : "#f3f4f6",
                            color: isActive ? "#166534" : "#4b5563",
                          }}
                        >
                          {status}
                        </span>
                      </td>

                      <td style={tdStyle}>{formatDate(driver.created_at)}</td>

                      <td style={tdStyle}>
                        <button
                          type="button"
                          onClick={() => openDetails(driver)}
                          style={viewButtonStyle}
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

      {showModal && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <h3 style={modalTitleStyle}>Add Driver</h3>
                <p style={modalDescriptionStyle}>
                  Create a driver login account and profile.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={closeButtonStyle}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleCreateDriver}>
              <div style={formGridStyle}>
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

                  <div style={passwordInputWrapperStyle}>
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={handleChange}
                      style={passwordInputStyle}
                      minLength={6}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      style={passwordToggleStyle}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>License Number</label>
                  <input
                    name="license_number"
                    value={form.license_number}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="XX-XX-XXXXXXXX"
                    maxLength={14}
                    required
                  />
                  <p style={helperTextStyle}>
                    Enter the number in this format: 01-02-12345678
                  </p>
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

              {error && <div style={modalErrorStyle}>{error}</div>}

              <div style={modalFooterStyle}>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  style={secondaryButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={primaryButtonStyle}
                >
                  {saving ? "Creating..." : "Create Driver"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetails && selectedDriver && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <h3 style={modalTitleStyle}>Driver Details</h3>
                <p style={modalDescriptionStyle}>
                  Driver account and license information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                disabled={saving}
                style={closeButtonStyle}
              >
                <FaTimes />
              </button>
            </div>

            <div style={{ padding: "24px" }}>
              <div style={profileHeaderStyle}>
                <div style={profileAvatarStyle}>
                  {getInitials(selectedDriver)}
                </div>

                <div>
                  <h3 style={{ margin: 0, color: "#111827" }}>
                    {getFullName(selectedDriver)}
                  </h3>
                  <p style={{ margin: "5px 0 0", color: "#6b7280" }}>
                    Driver ID #{selectedDriver.user_id}
                  </p>
                </div>

                <span
                  style={{
                    ...statusBadgeStyle,
                    marginLeft: "auto",
                    background:
                      getDriverStatus(selectedDriver) === "active"
                        ? "#dcfce7"
                        : "#f3f4f6",
                    color:
                      getDriverStatus(selectedDriver) === "active"
                        ? "#166534"
                        : "#4b5563",
                  }}
                >
                  {getDriverStatus(selectedDriver)}
                </span>
              </div>

              <div style={detailsGridStyle}>
                <DetailItem
                  label="First Name"
                  value={selectedDriver.first_name}
                />
                <DetailItem
                  label="Last Name"
                  value={selectedDriver.last_name}
                />
                <DetailItem label="Username" value={selectedDriver.username} />
                <DetailItem label="Mobile" value={selectedDriver.mobile} />
                <DetailItem label="Email" value={selectedDriver.email} />
                <DetailItem
                  label="License Number"
                  value={selectedDriver.license_number}
                />
                <DetailItem
                  label="License Expiry"
                  value={formatDate(selectedDriver.license_expiry)}
                />
                <DetailItem
                  label="Account Created"
                  value={formatDate(selectedDriver.created_at)}
                />
                <DetailItem
                  label="Employment Status"
                  value={selectedDriver.employment_status}
                />
              </div>
            </div>

            <div style={modalFooterStyle}>
              <button
                type="button"
                onClick={closeDetails}
                disabled={saving}
                style={secondaryButtonStyle}
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => openEdit(selectedDriver)}
                disabled={saving}
                style={editButtonStyle}
              >
                <FaEdit />
                Edit Driver
              </button>

              <button
                type="button"
                onClick={() => handleToggleStatus(selectedDriver)}
                disabled={saving}
                style={
                  getDriverStatus(selectedDriver) === "active"
                    ? dangerButtonStyle
                    : activateButtonStyle
                }
              >
                {getDriverStatus(selectedDriver) === "active" ? (
                  <>
                    <FaBan />
                    {saving ? "Updating..." : "Deactivate"}
                  </>
                ) : (
                  <>
                    <FaPowerOff />
                    {saving ? "Updating..." : "Activate"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingDriver && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <h3 style={modalTitleStyle}>Edit Driver</h3>
                <p style={modalDescriptionStyle}>
                  Update driver and license information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEdit}
                disabled={saving}
                style={closeButtonStyle}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleUpdateDriver}>
              <div style={formGridStyle}>
                <div>
                  <label style={labelStyle}>First Name</label>
                  <input
                    name="first_name"
                    value={editForm.first_name}
                    onChange={handleEditChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Last Name</label>
                  <input
                    name="last_name"
                    value={editForm.last_name}
                    onChange={handleEditChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Username</label>
                  <input
                    name="username"
                    value={editForm.username}
                    onChange={handleEditChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Mobile</label>
                  <input
                    name="mobile"
                    value={editForm.mobile}
                    onChange={handleEditChange}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Email</label>
                  <input
                    name="email"
                    type="email"
                    value={editForm.email}
                    onChange={handleEditChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    License Number (Nepal Smart Card)
                  </label>
                  <input
                    name="license_number"
                    value={editForm.license_number}
                    onChange={handleEditChange}
                    style={inputStyle}
                    placeholder="XX-XX-XXXXXXXX"
                    maxLength={14}
                    required
                  />
                  <p style={helperTextStyle}>
                    Enter the number in this format: 01-02-12345678
                  </p>
                </div>

                <div>
                  <label style={labelStyle}>License Expiry</label>
                  <input
                    name="license_expiry"
                    type="date"
                    value={editForm.license_expiry}
                    onChange={handleEditChange}
                    style={inputStyle}
                    required
                  />
                </div>
              </div>

              {error && <div style={modalErrorStyle}>{error}</div>}

              <div style={modalFooterStyle}>
                <button
                  type="button"
                  onClick={closeEdit}
                  disabled={saving}
                  style={secondaryButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={primaryButtonStyle}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div style={detailItemStyle}>
      <div style={detailLabelStyle}>{label}</div>
      <div style={detailValueStyle}>{value || "—"}</div>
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

const passwordInputWrapperStyle = {
  position: "relative",
  width: "100%",
};

const passwordInputStyle = {
  ...inputStyle,
  paddingRight: "42px",
};

const passwordToggleStyle = {
  position: "absolute",
  right: "12px",
  top: "50%",
  transform: "translateY(-50%)",
  border: "none",
  background: "transparent",
  color: "#6b7280",
  cursor: "pointer",
  fontSize: "16px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const helperTextStyle = {
  margin: "6px 0 0",
  fontSize: "12px",
  color: "#6b7280",
};

const overlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(15, 23, 42, 0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
  zIndex: 1000,
};

const modalStyle = {
  width: "100%",
  maxWidth: "720px",
  maxHeight: "90vh",
  overflowY: "auto",
  background: "#ffffff",
  borderRadius: "14px",
  boxShadow: "0 20px 50px rgba(0, 0, 0, 0.18)",
};

const modalHeaderStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "20px 24px",
  borderBottom: "1px solid #e5e7eb",
};

const modalTitleStyle = {
  margin: 0,
  color: "#111827",
  fontSize: "22px",
};

const modalDescriptionStyle = {
  margin: "6px 0 0",
  color: "#6b7280",
  fontSize: "14px",
};

const closeButtonStyle = {
  border: "none",
  background: "transparent",
  color: "#6b7280",
  cursor: "pointer",
  fontSize: "18px",
};

const formGridStyle = {
  padding: "24px",
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "18px",
};

const modalFooterStyle = {
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "10px",
  padding: "18px 24px",
  borderTop: "1px solid #e5e7eb",
};

const primaryButtonStyle = {
  border: "none",
  background: "#2563eb",
  color: "#ffffff",
  padding: "10px 16px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 600,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
};

const secondaryButtonStyle = {
  border: "1px solid #d1d5db",
  background: "#ffffff",
  color: "#374151",
  padding: "10px 16px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 600,
};

const viewButtonStyle = {
  border: "1px solid #bfdbfe",
  background: "#eff6ff",
  color: "#1d4ed8",
  padding: "7px 12px",
  borderRadius: "7px",
  cursor: "pointer",
  fontWeight: 600,
  display: "inline-flex",
  alignItems: "center",
  gap: "7px",
};

const editButtonStyle = {
  ...primaryButtonStyle,
  background: "#2563eb",
};

const dangerButtonStyle = {
  ...primaryButtonStyle,
  background: "#dc2626",
};

const activateButtonStyle = {
  ...primaryButtonStyle,
  background: "#15803d",
};

const statusBadgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "5px 10px",
  borderRadius: "999px",
  fontSize: "12px",
  fontWeight: 700,
};

const smallIconStyle = {
  color: "#6b7280",
  fontSize: "13px",
};

const errorMessageStyle = {
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
  borderRadius: "8px",
  padding: "14px 16px",
  marginBottom: "20px",
};

const modalErrorStyle = {
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
  borderRadius: "8px",
  padding: "12px 16px",
  margin: "0 24px 18px",
  fontSize: "14px",
};

const successMessageStyle = {
  background: "#f0fdf4",
  color: "#166534",
  border: "1px solid #bbf7d0",
  borderRadius: "8px",
  padding: "14px 16px",
  marginBottom: "20px",
};

const emptyStateStyle = {
  padding: "50px 20px",
  textAlign: "center",
  color: "#6b7280",
};

const profileHeaderStyle = {
  display: "flex",
  alignItems: "center",
  gap: "14px",
  paddingBottom: "22px",
  borderBottom: "1px solid #e5e7eb",
};

const profileAvatarStyle = {
  width: "55px",
  height: "55px",
  borderRadius: "50%",
  background: "#eff6ff",
  color: "#2563eb",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "19px",
  fontWeight: 700,
};

const detailsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "20px",
  paddingTop: "22px",
};

const detailItemStyle = {
  minWidth: 0,
};

const detailLabelStyle = {
  fontSize: "12px",
  color: "#6b7280",
  marginBottom: "6px",
};

const detailValueStyle = {
  fontSize: "14px",
  fontWeight: 600,
  color: "#111827",
  overflowWrap: "anywhere",
};

export default DriversManage;
