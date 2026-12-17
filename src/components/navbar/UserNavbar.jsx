import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaBars,
  FaBell,
  FaBus,
  FaChevronDown,
  FaHome,
  FaMapMarkedAlt,
  FaSignOutAlt,
  FaTachometerAlt,
  FaTicketAlt,
  FaTimes,
  FaUser,
} from "react-icons/fa";

import styles from "./UserNavbar.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000";

export default function UserNavbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const profileRef = useRef(null);
  const notificationRef = useRef(null);

  const firstName =
    user?.first_name || user?.firstName || user?.username || "User";

  const username =
    user?.username || user?.full_name || user?.first_name || "User";

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        return;
      }

      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch notifications.");
      }

      const data = await response.json();
      const notificationList = Array.isArray(data) ? data : [];

      setNotifications(notificationList);

      setUnreadCount(
        notificationList.filter((notification) => !notification.is_read).length,
      );
    } catch (error) {
      console.error("Notification fetch error:", error);
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to mark notification as read.");
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification.notification_id === notificationId
            ? { ...notification, is_read: true }
            : notification,
        ),
      );

      setUnreadCount((current) => Math.max(current - 1, 0));
    } catch (error) {
      console.error("Mark notification read error:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to mark notifications as read.");
      }

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
        })),
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications read error:", error);
    }
  };

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    setIsProfileOpen(false);
    navigate("/", { replace: true });
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }

      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const navClass = ({ isActive }) =>
    isActive ? styles.activeLink : styles.link;

  return (
    <nav className={styles.navbar}>
      <div className={styles.desktopNavigation}>
        <NavLink to="/dashboard" className={navClass}>
          <FaTachometerAlt />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/find-buses" className={navClass}>
          <FaBus />
          <span>Find Buses</span>
        </NavLink>

        <NavLink to="/bookings" className={navClass}>
          <FaTicketAlt />
          <span>My Bookings</span>
        </NavLink>

        <NavLink to="/tracking" className={navClass}>
          <FaMapMarkedAlt />
          <span>Track Bus</span>
        </NavLink>
      </div>

      <div className={styles.rightSection}>
        <div className={styles.notificationWrapper} ref={notificationRef}>
          <button
            type="button"
            className={`${styles.iconButton} ${
              isNotificationOpen ? styles.iconButtonActive : ""
            }`}
            onClick={() => {
              setIsNotificationOpen((current) => !current);
              setIsProfileOpen(false);
            }}
            aria-label="Notifications"
          >
            <FaBell />

            {unreadCount > 0 && (
              <span className={styles.notificationBadge}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationOpen && (
            <div className={styles.notificationDropdown}>
              <div className={styles.notificationHeader}>
                <div>
                  <strong>Notifications</strong>
                  <span>
                    {unreadCount > 0
                      ? `${unreadCount} unread`
                      : "You're all caught up"}
                  </span>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    className={styles.markAllButton}
                    onClick={markAllAsRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className={styles.emptyNotifications}>
                  <FaBell />
                  <strong>No notifications</strong>
                  <span>New booking updates will appear here.</span>
                </div>
              ) : (
                <div className={styles.notificationList}>
                  {notifications.slice(0, 5).map((notification) => (
                    <button
                      type="button"
                      key={notification.notification_id}
                      className={`${styles.notificationItem} ${
                        !notification.is_read ? styles.unreadNotification : ""
                      }`}
                      onClick={() => {
                        if (!notification.is_read) {
                          markNotificationAsRead(notification.notification_id);
                        }

                        if (notification.action_url) {
                          navigate(notification.action_url);
                          setIsNotificationOpen(false);
                        }
                      }}
                    >
                      <div className={styles.notificationDot} />

                      <div className={styles.notificationContent}>
                        <div className={styles.notificationTitle}>
                          {notification.title}
                        </div>

                        <div className={styles.notificationMessage}>
                          {notification.message}
                        </div>

                        <div className={styles.notificationTime}>
                          {new Date(notification.created_at).toLocaleString()}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                className={styles.viewAllButton}
                onClick={() => {
                  navigate("/notifications");
                  setIsNotificationOpen(false);
                }}
              >
                View all notifications
              </button>
            </div>
          )}
        </div>

        <div className={styles.profileWrapper} ref={profileRef}>
          <button
            type="button"
            className={`${styles.profileButton} ${
              isProfileOpen ? styles.profileButtonActive : ""
            }`}
            onClick={() => {
              setIsProfileOpen((current) => !current);
              setIsNotificationOpen(false);
            }}
          >
            <span className={styles.avatar}>
              {firstName.charAt(0).toUpperCase()}
            </span>

            <span className={styles.profileText}>
              <strong>{firstName}</strong>
              <small>Passenger</small>
            </span>

            <FaChevronDown
              className={`${styles.profileChevron} ${
                isProfileOpen ? styles.profileChevronOpen : ""
              }`}
            />
          </button>

          {isProfileOpen && (
            <div className={styles.profileDropdown}>
              <div className={styles.profileHeader}>
                <div className={styles.largeAvatar}>
                  {firstName.charAt(0).toUpperCase()}
                </div>

                <div>
                  <strong>{username}</strong>
                  <span>Passenger account</span>
                </div>
              </div>

              <div className={styles.profileLinks}>
                <button
                  type="button"
                  onClick={() => {
                    navigate("/dashboard");
                    setIsProfileOpen(false);
                  }}
                >
                  <FaTachometerAlt />
                  Dashboard
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigate("/bookings");
                    setIsProfileOpen(false);
                  }}
                >
                  <FaTicketAlt />
                  My Bookings
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigate("/account");
                    setIsProfileOpen(false);
                  }}
                >
                  <FaUser />
                  My Account
                </button>
              </div>

              <div className={styles.profileFooter}>
                <button type="button" onClick={handleLogout}>
                  <FaSignOutAlt />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className={styles.mobileMenuButton}
          onClick={() => setIsMenuOpen((current) => !current)}
          aria-label="Toggle navigation"
        >
          {isMenuOpen ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {isMenuOpen && (
        <div className={styles.mobileMenu}>
          <div className={styles.mobileUser}>
            <div className={styles.mobileUserInfo}>
              <span className={styles.mobileAvatar}>
                {firstName.charAt(0).toUpperCase()}
              </span>

              <div>
                <strong>{firstName}</strong>
                <span>Passenger account</span>
              </div>
            </div>
          </div>

          <div className={styles.mobileLinks}>
            <NavLink to="/dashboard" className={navClass} onClick={closeMenu}>
              <FaTachometerAlt />
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/find-buses" className={navClass} onClick={closeMenu}>
              <FaBus />
              <span>Find Buses</span>
            </NavLink>

            <NavLink to="/bookings" className={navClass} onClick={closeMenu}>
              <FaTicketAlt />
              <span>My Bookings</span>
            </NavLink>

            <NavLink to="/tracking" className={navClass} onClick={closeMenu}>
              <FaMapMarkedAlt />
              <span>Track Bus</span>
            </NavLink>

            <NavLink
              to="/notifications"
              className={navClass}
              onClick={closeMenu}
            >
              <FaBell />
              <span>Notifications</span>

              {unreadCount > 0 && (
                <span className={styles.mobileBadge}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </NavLink>

            <NavLink to="/account" className={navClass} onClick={closeMenu}>
              <FaUser />
              <span>My Account</span>
            </NavLink>

            <NavLink to="/" className={navClass} onClick={closeMenu}>
              <FaHome />
              <span>Home</span>
            </NavLink>
          </div>

          <button
            type="button"
            className={styles.mobileLogout}
            onClick={handleLogout}
          >
            <FaSignOutAlt />
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
