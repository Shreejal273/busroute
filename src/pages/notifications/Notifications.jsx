import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaBell,
  FaCheck,
  FaCheckDouble,
  FaClock,
  FaInfoCircle,
  FaExclamationCircle,
  FaTimesCircle,
} from "react-icons/fa";

import styles from "./Notifications.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000";

function getNotificationId(notification) {
  return (
    notification?.notification_id ??
    notification?.notificationId ??
    notification?.id ??
    null
  );
}

function getTitle(notification) {
  return (
    notification?.title || notification?.notification_title || "Notification"
  );
}

function getMessage(notification) {
  return (
    notification?.message ||
    notification?.notification_message ||
    notification?.body ||
    ""
  );
}

function getType(notification) {
  return String(
    notification?.type ||
      notification?.notification_type ||
      notification?.notificationType ||
      "info",
  )
    .trim()
    .toLowerCase();
}

function isRead(notification) {
  return (
    notification?.is_read === true ||
    notification?.isRead === true ||
    notification?.read === true
  );
}

function getCreatedAt(notification) {
  return (
    notification?.created_at ||
    notification?.createdAt ||
    notification?.notification_date ||
    notification?.notificationDate ||
    null
  );
}

function formatDateTime(value) {
  if (!value) {
    return "Just now";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getTypeIcon(type) {
  if (type.includes("cancel")) {
    return <FaTimesCircle />;
  }

  if (type.includes("success") || type.includes("confirm")) {
    return <FaCheck />;
  }

  if (type.includes("warning") || type.includes("alert")) {
    return <FaExclamationCircle />;
  }

  return <FaInfoCircle />;
}

function getTypeClass(type) {
  if (type.includes("cancel")) {
    return styles.typeCancelled;
  }

  if (type.includes("success") || type.includes("confirm")) {
    return styles.typeSuccess;
  }

  if (type.includes("warning") || type.includes("alert")) {
    return styles.typeWarning;
  }

  return styles.typeInfo;
}

function normalizeNotifications(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.notifications)) {
    return data.notifications;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

export default function Notifications() {
  const { token, isLoggedIn } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    if (!isLoggedIn || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/notifications`, {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });

      const text = await response.text();

      let data = {};

      try {
        data = JSON.parse(text);
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(data?.message || "Unable to load your notifications.");
      }

      setNotifications(normalizeNotifications(data));
    } catch (loadError) {
      console.error("Notifications load error:", loadError);
      setError(loadError.message || "Unable to load your notifications.");
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, token]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(() => {
    return notifications.filter((notification) => !isRead(notification)).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    const sorted = [...notifications].sort((a, b) => {
      const first = new Date(getCreatedAt(a) || 0).getTime();
      const second = new Date(getCreatedAt(b) || 0).getTime();

      return second - first;
    });

    if (activeFilter === "unread") {
      return sorted.filter((notification) => !isRead(notification));
    }

    return sorted;
  }, [notifications, activeFilter]);

  const markAsRead = async (notification) => {
    const notificationId = getNotificationId(notification);

    if (!notificationId || isRead(notification)) {
      return;
    }

    setProcessingId(notificationId);

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const text = await response.text();

      let data = {};

      try {
        data = JSON.parse(text);
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(
          data?.message || "Unable to mark notification as read.",
        );
      }

      setNotifications((current) =>
        current.map((item) => {
          const itemId = getNotificationId(item);

          if (itemId !== notificationId) {
            return item;
          }

          return {
            ...item,
            is_read: true,
            isRead: true,
            read: true,
          };
        }),
      );
    } catch (markError) {
      console.error("Mark notification error:", markError);
      setError(markError.message || "Unable to update the notification.");
    } finally {
      setProcessingId(null);
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) {
      return;
    }

    setMarkingAll(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const text = await response.text();

      let data = {};

      try {
        data = JSON.parse(text);
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(
          data?.message || "Unable to mark all notifications as read.",
        );
      }

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
          isRead: true,
          read: true,
        })),
      );
    } catch (markError) {
      console.error("Mark all notifications error:", markError);
      setError(
        markError.message || "Unable to mark all notifications as read.",
      );
    } finally {
      setMarkingAll(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className={styles.page}>
        <main className={styles.container}>
          <section className={styles.loginState}>
            <div className={styles.loginIcon}>
              <FaBell />
            </div>

            <span className={styles.eyebrow}>BUSROUTE</span>

            <h1>Login Required</h1>

            <p>Please login to view your notifications.</p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.container}>
        <header className={styles.pageHeader}>
          <div>
            <span className={styles.eyebrow}>BUSROUTE · ACCOUNT</span>

            <h1>Notifications</h1>

            <p>Stay updated about your bookings, payments and journeys.</p>
          </div>

          <div className={styles.headerMeta}>
            <div className={styles.unreadSummary}>
              <FaBell />

              <span>
                <strong>{unreadCount}</strong>
                <small>Unread</small>
              </span>
            </div>

            <button
              type="button"
              className={styles.markAllButton}
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || markingAll}
            >
              <FaCheckDouble />

              {markingAll ? "Updating..." : "Mark all as read"}
            </button>
          </div>
        </header>

        {error && (
          <div className={styles.errorBanner}>
            <div>
              <strong>Notification update failed</strong>
              <span>{error}</span>
            </div>

            <button type="button" onClick={loadNotifications}>
              Retry
            </button>
          </div>
        )}

        <section className={styles.panel}>
          <div className={styles.toolbar}>
            <div className={styles.filters}>
              <button
                type="button"
                className={
                  activeFilter === "all"
                    ? styles.filterActive
                    : styles.filterButton
                }
                onClick={() => setActiveFilter("all")}
              >
                All
                <span>{notifications.length}</span>
              </button>

              <button
                type="button"
                className={
                  activeFilter === "unread"
                    ? styles.filterActive
                    : styles.filterButton
                }
                onClick={() => setActiveFilter("unread")}
              >
                Unread
                <span>{unreadCount}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner} />

              <p>Loading your notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <FaBell />
              </div>

              <h2>
                {activeFilter === "unread"
                  ? "You're all caught up"
                  : "No notifications yet"}
              </h2>

              <p>
                {activeFilter === "unread"
                  ? "You have no unread notifications."
                  : "New booking and account updates will appear here."}
              </p>
            </div>
          ) : (
            <div className={styles.notificationList}>
              {filteredNotifications.map((notification) => {
                const notificationId = getNotificationId(notification);
                const read = isRead(notification);
                const type = getType(notification);

                return (
                  <article
                    key={notificationId}
                    className={`${styles.notificationItem} ${
                      !read ? styles.unread : ""
                    }`}
                  >
                    <div
                      className={`${styles.notificationIcon} ${getTypeClass(
                        type,
                      )}`}
                    >
                      {getTypeIcon(type)}
                    </div>

                    <div className={styles.notificationContent}>
                      <div className={styles.notificationTop}>
                        <div>
                          <h2>{getTitle(notification)}</h2>

                          {!read && (
                            <span className={styles.unreadBadge}>New</span>
                          )}
                        </div>

                        <time>
                          <FaClock />
                          {formatDateTime(getCreatedAt(notification))}
                        </time>
                      </div>

                      <p>{getMessage(notification)}</p>

                      {!read && (
                        <button
                          type="button"
                          className={styles.readButton}
                          onClick={() => markAsRead(notification)}
                          disabled={processingId === notificationId}
                        >
                          <FaCheck />

                          {processingId === notificationId
                            ? "Updating..."
                            : "Mark as read"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
