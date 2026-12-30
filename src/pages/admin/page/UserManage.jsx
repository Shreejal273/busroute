import React, { useEffect, useMemo, useState } from "react";
import {
  FaSearch,
  FaUsers,
  FaUser,
  FaPhone,
  FaMoneyBillWave,
  FaTimes,
  FaEdit,
  FaBan,
  FaCheckCircle,
  FaEnvelope,
} from "react-icons/fa";

const API_URL = "http://localhost:5000/api";

function UserManage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [selectedUser, setSelectedUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    mobile: "",
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const getToken = () => localStorage.getItem("token");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/users`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users.");
      }

      const userList = Array.isArray(data) ? data : [];

      setUsers(
        userList.filter((user) =>
          ["passenger", "admin"].includes(
            String(user.role || "").toLowerCase(),
          ),
        ),
      );
    } catch (error) {
      console.error(error);
      setError(error.message || "Failed to fetch users.");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return users.filter((user) => {
      const fullName = `${user.first_name || ""} ${user.last_name || ""}`
        .trim()
        .toLowerCase();

      const username = String(user.username || "").toLowerCase();
      const mobile = String(user.mobile || "").toLowerCase();
      const email = String(user.email || "").toLowerCase();

      const matchesSearch =
        !searchValue ||
        fullName.includes(searchValue) ||
        username.includes(searchValue) ||
        mobile.includes(searchValue) ||
        email.includes(searchValue);

      const matchesRole =
        roleFilter === "all" ||
        String(user.role || "").toLowerCase() === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const passengerUsers = users.filter(
    (user) => String(user.role || "").toLowerCase() === "passenger",
  );

  const totalUsers = users.length;

  const adminCount = users.filter(
    (user) => String(user.role || "").toLowerCase() === "admin",
  ).length;

  const passengerCount = passengerUsers.length;

  const totalRevenue = users.reduce(
    (total, user) => total + (Number(user.total_spent) || 0),
    0,
  );

  const formatCurrency = (value) => {
    return `Rs. ${Number(value || 0).toLocaleString()}`;
  };

  const getFullName = (user) => {
    const name = `${user.first_name || ""} ${user.last_name || ""}`.trim();
    return name || "Unnamed User";
  };

  const getInitials = (user) => {
    const first = user.first_name?.charAt(0)?.toUpperCase() || "";
    const last = user.last_name?.charAt(0)?.toUpperCase() || "";

    return `${first}${last}` || user.username?.charAt(0)?.toUpperCase() || "U";
  };

  const getStatus = (user) => {
    return String(user.account_status || "active").toLowerCase();
  };

  const openEditModal = (user) => {
    setError("");
    setSuccess("");
    setSelectedUser(null);

    setEditForm({
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      username: user.username || "",
      email: user.email || "",
      mobile: user.mobile || "",
    });

    setEditingUser(user);
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdateUser = async (event) => {
    event.preventDefault();

    if (!editingUser) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/users/${editingUser.user_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            first_name: editForm.first_name.trim(),
            last_name: editForm.last_name.trim(),
            username: editForm.username.trim(),
            email: editForm.email.trim(),
            mobile: editForm.mobile.trim(),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update user.");
      }

      setEditingUser(null);
      setSuccess("Passenger details updated successfully.");
      await fetchUsers();
    } catch (error) {
      console.error(error);
      setError(error.message || "Failed to update user.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = async (user) => {
    const currentStatus = getStatus(user);
    const newStatus = currentStatus === "active" ? "inactive" : "active";

    const action = newStatus === "inactive" ? "deactivate" : "reactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${getFullName(user)}'s account?`,
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/users/${user.user_id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            account_status: newStatus,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update account status.");
      }

      setSelectedUser(null);
      setSuccess(
        newStatus === "inactive"
          ? "Passenger account deactivated successfully."
          : "Passenger account reactivated successfully.",
      );

      await fetchUsers();
    } catch (error) {
      console.error(error);
      setError(error.message || "Failed to update account status.");
    } finally {
      setActionLoading(false);
    }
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
            Users
          </h2>

          <p style={{ margin: "6px 0 0", color: "#6b7280" }}>
            Manage passenger accounts and view their booking activity.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchUsers}
          disabled={loading}
          style={primaryButtonStyle}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <StatCard icon={<FaUsers />} label="Total Users" value={totalUsers} />

        <StatCard icon={<FaUser />} label="Passengers" value={passengerCount} />

        <StatCard
          icon={<FaUsers />}
          label="Administrators"
          value={adminCount}
        />

        <StatCard
          icon={<FaMoneyBillWave />}
          label="Confirmed Revenue"
          value={formatCurrency(totalRevenue)}
          small
        />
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
            placeholder="Search name, username, email or mobile..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={inputStyle}
          />
        </div>

        <select
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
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
          <option value="all">All Roles</option>
          <option value="passenger">Passengers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {error && <div style={errorStyle}>{error}</div>}

      {success && <div style={successStyle}>{success}</div>}

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <div style={emptyStyle}>Loading users...</div>
        ) : filteredUsers.length === 0 ? (
          <div style={emptyStyle}>No users found.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "1050px",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#f9fafb",
                    borderBottom: "1px solid #e5e7eb",
                  }}
                >
                  <th style={thStyle}>User</th>
                  <th style={thStyle}>Username</th>
                  <th style={thStyle}>Mobile</th>
                  <th style={thStyle}>Role</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Bookings</th>
                  <th style={thStyle}>Total Spent</th>
                  <th style={thStyle}>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => {
                  const isAdmin =
                    String(user.role || "").toLowerCase() === "admin";

                  const isActive = getStatus(user) === "active";

                  return (
                    <tr
                      key={user.user_id}
                      style={{ borderBottom: "1px solid #f0f0f0" }}
                    >
                      <td style={tdStyle}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          <div style={avatarStyle}>{getInitials(user)}</div>

                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                color: "#111827",
                              }}
                            >
                              {getFullName(user)}
                            </div>

                            <div
                              style={{
                                fontSize: "12px",
                                color: "#9ca3af",
                                marginTop: "2px",
                              }}
                            >
                              ID #{user.user_id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={tdStyle}>{user.username || "—"}</td>

                      <td style={tdStyle}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "7px",
                          }}
                        >
                          <FaPhone
                            style={{ color: "#9ca3af", fontSize: "12px" }}
                          />
                          {user.mobile || "—"}
                        </div>
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            ...badgeStyle,
                            background: isAdmin ? "#ede9fe" : "#ecfdf5",
                            color: isAdmin ? "#6d28d9" : "#047857",
                          }}
                        >
                          {isAdmin ? "Admin" : "Passenger"}
                        </span>
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            ...badgeStyle,
                            background: isActive ? "#dcfce7" : "#fee2e2",
                            color: isActive ? "#166534" : "#b91c1c",
                          }}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td style={{ ...tdStyle, fontWeight: 600 }}>
                        {user.booking_count ?? 0}
                      </td>

                      <td style={{ ...tdStyle, fontWeight: 600 }}>
                        {formatCurrency(user.total_spent)}
                      </td>

                      <td style={tdStyle}>
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          style={secondaryButtonStyle}
                        >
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

      <div
        style={{
          marginTop: "14px",
          color: "#6b7280",
          fontSize: "13px",
        }}
      >
        Showing <strong>{filteredUsers.length}</strong> of{" "}
        <strong>{users.length}</strong> users
      </div>

      {selectedUser && (
        <Modal onClose={() => setSelectedUser(null)}>
          <div style={modalHeaderStyle}>
            <div>
              <h3 style={modalTitleStyle}>User Details</h3>
              <div style={modalSubtitleStyle}>
                User ID #{selectedUser.user_id}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              style={closeButtonStyle}
            >
              <FaTimes />
            </button>
          </div>

          <div style={{ padding: "22px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                marginBottom: "24px",
              }}
            >
              <div
                style={{
                  ...avatarStyle,
                  width: "58px",
                  height: "58px",
                  fontSize: "20px",
                }}
              >
                {getInitials(selectedUser)}
              </div>

              <div>
                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: "#111827",
                  }}
                >
                  {getFullName(selectedUser)}
                </div>

                <div style={{ color: "#6b7280", marginTop: "3px" }}>
                  @{selectedUser.username}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "14px",
              }}
            >
              <DetailBox label="Email" value={selectedUser.email || "—"} />
              <DetailBox label="Mobile" value={selectedUser.mobile || "—"} />
              <DetailBox label="Role" value={selectedUser.role || "—"} />
              <DetailBox
                label="Account Status"
                value={getStatus(selectedUser)}
              />
              <DetailBox
                label="Confirmed Bookings"
                value={selectedUser.booking_count ?? 0}
              />
              <DetailBox
                label="Total Spent"
                value={formatCurrency(selectedUser.total_spent)}
              />
            </div>

            {String(selectedUser.role || "").toLowerCase() === "passenger" && (
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap",
                  marginTop: "24px",
                }}
              >
                <button
                  type="button"
                  onClick={() => openEditModal(selectedUser)}
                  disabled={actionLoading}
                  style={primaryButtonStyle}
                >
                  <FaEdit /> Edit Passenger
                </button>

                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedUser)}
                  disabled={actionLoading}
                  style={{
                    ...actionButtonStyle,
                    background:
                      getStatus(selectedUser) === "active"
                        ? "#fee2e2"
                        : "#dcfce7",
                    color:
                      getStatus(selectedUser) === "active"
                        ? "#b91c1c"
                        : "#166534",
                  }}
                >
                  {getStatus(selectedUser) === "active" ? (
                    <>
                      <FaBan /> Deactivate
                    </>
                  ) : (
                    <>
                      <FaCheckCircle /> Activate
                    </>
                  )}
                </button>
              </div>
            )}

            {String(selectedUser.role || "").toLowerCase() === "admin" && (
              <p
                style={{
                  margin: "22px 0 0",
                  padding: "12px",
                  borderRadius: "8px",
                  background: "#f3f4f6",
                  color: "#4b5563",
                  fontSize: "13px",
                }}
              >
                Administrator accounts cannot be edited or deactivated from this
                page.
              </p>
            )}
          </div>
        </Modal>
      )}

      {editingUser && (
        <Modal onClose={() => !actionLoading && setEditingUser(null)}>
          <div style={modalHeaderStyle}>
            <div>
              <h3 style={modalTitleStyle}>Edit Passenger</h3>
              <div style={modalSubtitleStyle}>
                User ID #{editingUser.user_id}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setEditingUser(null)}
              disabled={actionLoading}
              style={closeButtonStyle}
            >
              <FaTimes />
            </button>
          </div>

          <form onSubmit={handleUpdateUser} style={{ padding: "22px" }}>
            <div style={formGridStyle}>
              <FormField
                label="First Name"
                name="first_name"
                value={editForm.first_name}
                onChange={handleEditChange}
              />

              <FormField
                label="Last Name"
                name="last_name"
                value={editForm.last_name}
                onChange={handleEditChange}
              />

              <FormField
                label="Username"
                name="username"
                value={editForm.username}
                onChange={handleEditChange}
              />

              <FormField
                label="Email"
                name="email"
                type="email"
                value={editForm.email}
                onChange={handleEditChange}
              />

              <FormField
                label="Mobile"
                name="mobile"
                value={editForm.mobile}
                onChange={handleEditChange}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                disabled={actionLoading}
                style={secondaryButtonStyle}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={actionLoading}
                style={primaryButtonStyle}
              >
                {actionLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, small = false }) {
  return (
    <div style={statCardStyle}>
      <div style={statIconStyle}>{icon}</div>

      <div>
        <div style={statLabelStyle}>{label}</div>

        <div
          style={{
            ...statValueStyle,
            fontSize: small ? "20px" : "24px",
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        zIndex: 1000,
        overflowY: "auto",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "550px",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#ffffff",
          borderRadius: "14px",
          boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function FormField({ label, name, value, onChange, type = "text" }) {
  return (
    <label style={{ display: "block" }}>
      <span
        style={{
          display: "block",
          fontSize: "13px",
          fontWeight: 600,
          color: "#374151",
          marginBottom: "7px",
        }}
      >
        {label}
      </span>

      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required
        style={{
          width: "100%",
          boxSizing: "border-box",
          padding: "11px 12px",
          border: "1px solid #d1d5db",
          borderRadius: "8px",
          outline: "none",
          fontSize: "14px",
        }}
      />
    </label>
  );
}

function DetailBox({ label, value }) {
  return (
    <div
      style={{
        background: "#f9fafb",
        border: "1px solid #e5e7eb",
        borderRadius: "9px",
        padding: "14px",
        minWidth: 0,
      }}
    >
      <div
        style={{
          fontSize: "12px",
          color: "#6b7280",
          marginBottom: "5px",
        }}
      >
        {label}
      </div>

      <div
        style={{
          fontWeight: 600,
          color: "#111827",
          overflowWrap: "anywhere",
          textTransform: label === "Account Status" ? "capitalize" : "none",
        }}
      >
        {value}
      </div>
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
  background: "#f3f4f6",
  color: "#374151",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const statLabelStyle = {
  fontSize: "13px",
  color: "#6b7280",
  marginBottom: "3px",
};

const statValueStyle = {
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
  letterSpacing: "0.03em",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "14px 16px",
  fontSize: "14px",
  color: "#374151",
  whiteSpace: "nowrap",
};

const avatarStyle = {
  width: "40px",
  height: "40px",
  borderRadius: "50%",
  background: "#eef2ff",
  color: "#4f46e5",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 700,
  flexShrink: 0,
};

const badgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "5px 10px",
  borderRadius: "999px",
  fontSize: "12px",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

const primaryButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  border: "none",
  background: "#2563eb",
  color: "#ffffff",
  padding: "10px 16px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "13px",
};

const secondaryButtonStyle = {
  border: "1px solid #d1d5db",
  background: "#ffffff",
  color: "#374151",
  padding: "7px 12px",
  borderRadius: "7px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "13px",
};

const actionButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  border: "none",
  padding: "10px 14px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "13px",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 14px 11px 40px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  outline: "none",
  fontSize: "14px",
};

const formGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "16px",
};

const modalHeaderStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "18px 20px",
  borderBottom: "1px solid #e5e7eb",
};

const modalTitleStyle = {
  margin: 0,
  fontSize: "20px",
  color: "#111827",
};

const modalSubtitleStyle = {
  color: "#9ca3af",
  fontSize: "12px",
  marginTop: "3px",
};

const closeButtonStyle = {
  border: "none",
  background: "transparent",
  color: "#6b7280",
  fontSize: "18px",
  cursor: "pointer",
};

const emptyStyle = {
  padding: "50px",
  textAlign: "center",
  color: "#6b7280",
};

const errorStyle = {
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
  borderRadius: "8px",
  padding: "14px 16px",
  marginBottom: "20px",
};

const successStyle = {
  background: "#ecfdf5",
  color: "#047857",
  border: "1px solid #a7f3d0",
  borderRadius: "8px",
  padding: "14px 16px",
  marginBottom: "20px",
};

export default UserManage;
