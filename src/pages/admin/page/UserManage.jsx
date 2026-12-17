import React, { useEffect, useMemo, useState } from "react";
import {
  FaSearch,
  FaUsers,
  FaUser,
  FaPhone,
  FaMoneyBillWave,
  FaTimes,
} from "react-icons/fa";

const API_URL = "http://localhost:5000/api";

function UserManage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/admin/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users.");
      }

      setUsers(Array.isArray(data) ? data : []);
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

      const matchesSearch =
        !searchValue ||
        fullName.includes(searchValue) ||
        username.includes(searchValue) ||
        mobile.includes(searchValue);

      const matchesRole =
        roleFilter === "all" ||
        String(user.role || "").toLowerCase() === roleFilter.toLowerCase();

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const totalUsers = users.length;

  const adminCount = users.filter(
    (user) => String(user.role || "").toLowerCase() === "admin",
  ).length;

  const passengerCount = users.filter(
    (user) => String(user.role || "").toLowerCase() !== "admin",
  ).length;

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
            Users
          </h2>

          <p
            style={{
              margin: "6px 0 0",
              color: "#6b7280",
            }}
          >
            View registered users and their booking activity.
          </p>
        </div>

        {/* BLUE REFRESH BUTTON */}
        <button
          type="button"
          onClick={fetchUsers}
          style={{
            border: "none",
            background: "#2563eb",
            color: "#ffffff",
            padding: "10px 18px",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Refresh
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
        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaUsers />
          </div>

          <div>
            <div style={statLabelStyle}>Total Users</div>

            <div style={statValueStyle}>{totalUsers}</div>
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaUser />
          </div>

          <div>
            <div style={statLabelStyle}>Passengers</div>

            <div style={statValueStyle}>{passengerCount}</div>
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaUsers />
          </div>

          <div>
            <div style={statLabelStyle}>Administrators</div>

            <div style={statValueStyle}>{adminCount}</div>
          </div>
        </div>

        <div style={statCardStyle}>
          <div style={statIconStyle}>
            <FaMoneyBillWave />
          </div>

          <div>
            <div style={statLabelStyle}>Confirmed Revenue</div>

            <div
              style={{
                ...statValueStyle,
                fontSize: "20px",
              }}
            >
              {formatCurrency(totalRevenue)}
            </div>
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
            placeholder="Search name, username or mobile..."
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
          <option value="user">Users</option>
          <option value="admin">Admins</option>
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
              padding: "50px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            Loading users...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div
            style={{
              padding: "50px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            No users found.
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
                minWidth: "900px",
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
                  <th style={thStyle}>Bookings</th>
                  <th style={thStyle}>Total Spent</th>
                  <th style={thStyle}>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr
                    key={user.user_id}
                    style={{
                      borderBottom: "1px solid #f0f0f0",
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
                            background: "#eef2ff",
                            color: "#4f46e5",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(user)}
                        </div>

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
                          style={{
                            color: "#9ca3af",
                            fontSize: "12px",
                          }}
                        />

                        {user.mobile || "—"}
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
                          fontWeight: 600,
                          background:
                            String(user.role || "").toLowerCase() === "admin"
                              ? "#ede9fe"
                              : "#ecfdf5",
                          color:
                            String(user.role || "").toLowerCase() === "admin"
                              ? "#6d28d9"
                              : "#047857",
                        }}
                      >
                        {user.role || "user"}
                      </span>
                    </td>

                    <td
                      style={{
                        ...tdStyle,
                        fontWeight: 600,
                      }}
                    >
                      {user.booking_count}
                    </td>

                    <td
                      style={{
                        ...tdStyle,
                        fontWeight: 600,
                      }}
                    >
                      {formatCurrency(user.total_spent)}
                    </td>

                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => setSelectedUser(user)}
                        style={{
                          border: "1px solid #d1d5db",
                          background: "#ffffff",
                          color: "#374151",
                          padding: "7px 12px",
                          borderRadius: "7px",
                          cursor: "pointer",
                          fontWeight: 600,
                          fontSize: "13px",
                        }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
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
        <div
          onClick={() => setSelectedUser(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "500px",
              background: "#ffffff",
              borderRadius: "14px",
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "18px 20px",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "20px",
                    color: "#111827",
                  }}
                >
                  User Details
                </h3>

                <div
                  style={{
                    color: "#9ca3af",
                    fontSize: "12px",
                    marginTop: "3px",
                  }}
                >
                  User ID #{selectedUser.user_id}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#6b7280",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
              >
                <FaTimes />
              </button>
            </div>

            <div
              style={{
                padding: "22px",
              }}
            >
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
                    width: "58px",
                    height: "58px",
                    borderRadius: "50%",
                    background: "#eef2ff",
                    color: "#4f46e5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    fontWeight: 700,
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

                  <div
                    style={{
                      color: "#6b7280",
                      marginTop: "3px",
                    }}
                  >
                    @{selectedUser.username}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                }}
              >
                <DetailBox label="Mobile" value={selectedUser.mobile || "—"} />

                <DetailBox label="Role" value={selectedUser.role || "user"} />

                <DetailBox
                  label="Confirmed Bookings"
                  value={selectedUser.booking_count}
                />

                <DetailBox
                  label="Total Spent"
                  value={formatCurrency(selectedUser.total_spent)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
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
};

const statLabelStyle = {
  fontSize: "13px",
  color: "#6b7280",
  marginBottom: "3px",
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
  letterSpacing: "0.03em",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "14px 16px",
  fontSize: "14px",
  color: "#374151",
  whiteSpace: "nowrap",
};

export default UserManage;
