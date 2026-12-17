import React, { useEffect, useState } from "react";
import {
  FaBell,
  FaCheck,
  FaCheckDouble,
  FaTrash,
  FaSyncAlt,
  FaTimes,
} from "react-icons/fa";

const API_URL = "http://localhost:5000/api";

const TYPE_LABELS = {
  booking_confirmed: "Booking Confirmed",
  payment_confirmed: "Payment Confirmed",
  departure_reminder: "Departure Reminder",
  boarding_reminder: "Boarding Reminder",
  bus_delayed: "Bus Delayed",
  schedule_changed: "Schedule Changed",
  pickup_changed: "Pickup Changed",
  bus_cancelled: "Bus Cancelled",
  booking_cancelled: "Booking Cancelled",
  refund_processed: "Refund Processed",
  seat_changed: "Seat Changed",
  trip_started: "Trip Started",
  trip_arrived: "Trip Arrived",
  system: "System",
  promotion: "Promotion",
};

function getTypeLabel(type) {
  return TYPE_LABELS[type] || type || "Notification";
}

function getPriorityStyle(priority) {
  switch (priority) {
    case "critical":
      return {
        background: "#fee2e2",
        color: "#b91c1c",
      };
    case "high":
      return {
        background: "#fef3c7",
        color: "#92400e",
      };
    case "low":
      return {
        background: "#f3f4f6",
        color: "#4b5563",
      };
    default:
      return {
        background: "#eff6ff",
        color: "#2563eb",
      };
  }
}

function formatDate(date) {
  if (!date) {
    return "-";
  }

  return new Date(date).toLocaleString();
}

function StatCard({ title, value, icon }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        padding: "18px",
        display: "flex",
        alignItems: "center",
        gap: "14px",
      }}
    >
      <div
        style={{
          width: "42px",
          height: "42px",
          borderRadius: "8px",
          background: "#eff6ff",
          color: "#2563eb",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      <div>
        <div
          style={{
            fontSize: "13px",
            color: "#6b7280",
            marginBottom: "4px",
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: "24px",
            fontWeight: "700",
            color: "#111827",
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function DetailBox({ label, value }) {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: "7px",
        padding: "12px",
        background: "#f9fafb",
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
          fontSize: "14px",
          color: "#111827",
          wordBreak: "break-word",
        }}
      >
        {value || "-"}
      </div>
    </div>
  );
}

export default function NotificationsManage() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedNotification, setSelectedNotification] = useState(null);

  const token = localStorage.getItem("token");

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/notifications`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch notifications.");
      }

      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Notification fetch error:", err);
      setError(err.message || "Failed to fetch notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (notificationId) => {
    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: getHeaders(),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to mark notification as read.");
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification.notification_id === notificationId
            ? {
                ...notification,
                is_read: true,
              }
            : notification,
        ),
      );

      if (selectedNotification?.notification_id === notificationId) {
        setSelectedNotification({
          ...selectedNotification,
          is_read: true,
        });
      }

      setSuccess("Notification marked as read.");
    } catch (err) {
      console.error("Mark read error:", err);
      setError(err.message || "Failed to mark notification as read.");
    } finally {
      setActionLoading(false);
    }
  };

  const markAllAsRead = async () => {
    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/admin/notifications/read-all`, {
        method: "PATCH",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to mark notifications as read.",
        );
      }

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
        })),
      );

      setSuccess(`${data.updatedCount || 0} notification(s) marked as read.`);
    } catch (err) {
      console.error("Mark all read error:", err);
      setError(err.message || "Failed to mark notifications as read.");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteNotification = async (notificationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/admin/notifications/${notificationId}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete notification.");
      }

      setNotifications((current) =>
        current.filter(
          (notification) => notification.notification_id !== notificationId,
        ),
      );

      if (selectedNotification?.notification_id === notificationId) {
        setSelectedNotification(null);
      }

      setSuccess("Notification deleted successfully.");
    } catch (err) {
      console.error("Delete notification error:", err);
      setError(err.message || "Failed to delete notification.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") {
      return !notification.is_read;
    }

    if (filter === "read") {
      return notification.is_read;
    }

    return true;
  });

  const totalCount = notifications.length;

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  const readCount = notifications.filter(
    (notification) => notification.is_read,
  ).length;

  return (
    <div
      style={{
        padding: "24px",
        maxWidth: "1400px",
        margin: "0 auto",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "24px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "26px",
              fontWeight: "700",
              color: "#111827",
            }}
          >
            Notifications
          </h2>

          <p
            style={{
              margin: "6px 0 0",
              color: "#6b7280",
              fontSize: "14px",
            }}
          >
            Manage passenger and system notifications.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={markAllAsRead}
            disabled={actionLoading || unreadCount === 0}
            style={{
              border: "1px solid #d1d5db",
              background: "#ffffff",
              color: "#374151",
              borderRadius: "7px",
              padding: "9px 13px",
              display: "flex",
              alignItems: "center",
              gap: "7px",
              cursor:
                actionLoading || unreadCount === 0 ? "not-allowed" : "pointer",
              opacity: actionLoading || unreadCount === 0 ? 0.6 : 1,
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            <FaCheckDouble />
            Mark All Read
          </button>

          <button
            type="button"
            onClick={fetchNotifications}
            disabled={loading}
            style={{
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              borderRadius: "7px",
              padding: "9px 13px",
              display: "flex",
              alignItems: "center",
              gap: "7px",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            <FaSyncAlt />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginBottom: "16px",
            padding: "11px 14px",
            borderRadius: "7px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: "14px",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            marginBottom: "16px",
            padding: "11px 14px",
            borderRadius: "7px",
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#166534",
            fontSize: "14px",
          }}
        >
          {success}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <StatCard
          title="Total Notifications"
          value={totalCount}
          icon={<FaBell />}
        />

        <StatCard title="Unread" value={unreadCount} icon={<FaBell />} />

        <StatCard title="Read" value={readCount} icon={<FaCheck />} />
      </div>

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "8px",
          marginBottom: "16px",
          padding: "14px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: "13px",
            fontWeight: "600",
            color: "#374151",
            marginRight: "4px",
          }}
        >
          Filter:
        </span>

        {[
          ["all", `All (${totalCount})`],
          ["unread", `Unread (${unreadCount})`],
          ["read", `Read (${readCount})`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            style={{
              border: "1px solid #d1d5db",
              background: filter === value ? "#2563eb" : "#ffffff",
              color: filter === value ? "#ffffff" : "#374151",
              borderRadius: "7px",
              padding: "7px 12px",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "8px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "16px 18px",
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: "16px",
                fontWeight: "700",
                color: "#111827",
              }}
            >
              Notification List
            </h3>

            <p
              style={{
                margin: "4px 0 0",
                color: "#6b7280",
                fontSize: "13px",
              }}
            >
              {filteredNotifications.length} notification
              {filteredNotifications.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {loading ? (
          <div
            style={{
              padding: "50px 20px",
              textAlign: "center",
              color: "#6b7280",
              fontSize: "14px",
            }}
          >
            Loading notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div
            style={{
              padding: "60px 20px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            <FaBell
              style={{
                fontSize: "30px",
                marginBottom: "12px",
                color: "#9ca3af",
              }}
            />

            <div
              style={{
                fontWeight: "600",
                color: "#374151",
                marginBottom: "5px",
              }}
            >
              No notifications found
            </div>

            <div
              style={{
                fontSize: "13px",
              }}
            >
              Notifications will appear here when they are created.
            </div>
          </div>
        ) : (
          <div>
            {filteredNotifications.map((notification, index) => {
              const priorityStyle = getPriorityStyle(notification.priority);

              return (
                <div
                  key={notification.notification_id}
                  onClick={() => setSelectedNotification(notification)}
                  style={{
                    padding: "16px 18px",
                    borderBottom:
                      index === filteredNotifications.length - 1
                        ? "none"
                        : "1px solid #e5e7eb",
                    background: notification.is_read ? "#ffffff" : "#f8fbff",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                    }}
                  >
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        minWidth: "38px",
                        borderRadius: "8px",
                        background: notification.is_read
                          ? "#f3f4f6"
                          : "#eff6ff",
                        color: notification.is_read ? "#6b7280" : "#2563eb",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <FaBell />
                    </div>

                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "7px",
                          flexWrap: "wrap",
                          marginBottom: "5px",
                        }}
                      >
                        <strong
                          style={{
                            color: "#111827",
                            fontSize: "14px",
                          }}
                        >
                          {notification.title}
                        </strong>

                        <span
                          style={{
                            background: priorityStyle.background,
                            color: priorityStyle.color,
                            borderRadius: "999px",
                            padding: "3px 7px",
                            fontSize: "10px",
                            fontWeight: "700",
                            textTransform: "uppercase",
                          }}
                        >
                          {notification.priority || "normal"}
                        </span>

                        {!notification.is_read && (
                          <span
                            style={{
                              background: "#2563eb",
                              color: "#ffffff",
                              borderRadius: "999px",
                              padding: "3px 7px",
                              fontSize: "10px",
                              fontWeight: "700",
                            }}
                          >
                            UNREAD
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          color: "#4b5563",
                          fontSize: "13px",
                          lineHeight: "1.5",
                          marginBottom: "7px",
                        }}
                      >
                        {notification.message}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "14px",
                          flexWrap: "wrap",
                          color: "#6b7280",
                          fontSize: "12px",
                        }}
                      >
                        <span>
                          Type: {getTypeLabel(notification.notification_type)}
                        </span>

                        <span>
                          User:{" "}
                          {notification.user_name ||
                            notification.user_email ||
                            `#${notification.user_id}`}
                        </span>

                        <span>{formatDate(notification.created_at)}</span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flexShrink: 0,
                      }}
                      onClick={(event) => event.stopPropagation()}
                    >
                      {!notification.is_read && (
                        <button
                          type="button"
                          title="Mark as read"
                          onClick={() =>
                            markAsRead(notification.notification_id)
                          }
                          disabled={actionLoading}
                          style={{
                            width: "32px",
                            height: "32px",
                            border: "1px solid #d1d5db",
                            background: "#ffffff",
                            color: "#2563eb",
                            borderRadius: "6px",
                            cursor: actionLoading ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <FaCheck />
                        </button>
                      )}

                      <button
                        type="button"
                        title="Delete notification"
                        onClick={() =>
                          deleteNotification(notification.notification_id)
                        }
                        disabled={actionLoading}
                        style={{
                          width: "32px",
                          height: "32px",
                          border: "1px solid #fecaca",
                          background: "#ffffff",
                          color: "#dc2626",
                          borderRadius: "6px",
                          cursor: actionLoading ? "not-allowed" : "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedNotification && (
        <div
          onClick={() => setSelectedNotification(null)}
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
              background: "#ffffff",
              width: "100%",
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "8px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{
                padding: "16px 18px",
                borderBottom: "1px solid #e5e7eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    color: "#111827",
                    fontSize: "17px",
                    fontWeight: "700",
                  }}
                >
                  Notification Details
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                style={{
                  width: "32px",
                  height: "32px",
                  border: "1px solid #e5e7eb",
                  background: "#ffffff",
                  color: "#374151",
                  borderRadius: "6px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaTimes />
              </button>
            </div>

            <div
              style={{
                padding: "20px",
              }}
            >
              <div
                style={{
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#6b7280",
                    marginBottom: "5px",
                  }}
                >
                  Title
                </div>

                <div
                  style={{
                    fontSize: "19px",
                    fontWeight: "700",
                    color: "#111827",
                  }}
                >
                  {selectedNotification.title}
                </div>
              </div>

              <div
                style={{
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#6b7280",
                    marginBottom: "5px",
                  }}
                >
                  Message
                </div>

                <div
                  style={{
                    color: "#374151",
                    fontSize: "14px",
                    lineHeight: "1.6",
                  }}
                >
                  {selectedNotification.message}
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: "10px",
                  marginBottom: "20px",
                }}
              >
                <DetailBox
                  label="Notification Type"
                  value={getTypeLabel(selectedNotification.notification_type)}
                />

                <DetailBox
                  label="Priority"
                  value={selectedNotification.priority}
                />

                <DetailBox
                  label="Status"
                  value={selectedNotification.is_read ? "Read" : "Unread"}
                />

                <DetailBox
                  label="User"
                  value={
                    selectedNotification.user_name ||
                    selectedNotification.user_email ||
                    `#${selectedNotification.user_id}`
                  }
                />

                <DetailBox
                  label="Booking ID"
                  value={selectedNotification.booking_id}
                />

                <DetailBox
                  label="Booking Leg ID"
                  value={selectedNotification.booking_leg_id}
                />

                <DetailBox
                  label="Schedule ID"
                  value={selectedNotification.schedule_id}
                />

                <DetailBox
                  label="Created"
                  value={formatDate(selectedNotification.created_at)}
                />
              </div>

              {selectedNotification.metadata && (
                <div
                  style={{
                    marginBottom: "20px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: "700",
                      color: "#374151",
                      marginBottom: "7px",
                    }}
                  >
                    Metadata
                  </div>

                  <pre
                    style={{
                      margin: 0,
                      padding: "12px",
                      background: "#111827",
                      color: "#e5e7eb",
                      borderRadius: "7px",
                      overflowX: "auto",
                      fontSize: "12px",
                    }}
                  >
                    {JSON.stringify(selectedNotification.metadata, null, 2)}
                  </pre>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                {!selectedNotification.is_read && (
                  <button
                    type="button"
                    onClick={() =>
                      markAsRead(selectedNotification.notification_id)
                    }
                    disabled={actionLoading}
                    style={{
                      border: "none",
                      background: "#2563eb",
                      color: "#ffffff",
                      borderRadius: "7px",
                      padding: "9px 14px",
                      cursor: actionLoading ? "not-allowed" : "pointer",
                      fontWeight: "600",
                      fontSize: "14px",
                    }}
                  >
                    <FaCheck style={{ marginRight: "7px" }} />
                    Mark as Read
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    deleteNotification(selectedNotification.notification_id)
                  }
                  disabled={actionLoading}
                  style={{
                    border: "1px solid #fecaca",
                    background: "#ffffff",
                    color: "#dc2626",
                    borderRadius: "7px",
                    padding: "9px 14px",
                    cursor: actionLoading ? "not-allowed" : "pointer",
                    fontWeight: "600",
                    fontSize: "14px",
                  }}
                >
                  <FaTrash style={{ marginRight: "7px" }} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
