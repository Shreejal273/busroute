import React from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBell,
  FaBook,
  FaCheckCircle,
  FaEnvelope,
  FaPhone,
  FaSignOutAlt,
  FaTicketAlt,
  FaUser,
} from "react-icons/fa";

import styles from "./Account.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Account() {
  const navigate = useNavigate();

  const { user, logout, isLoggedIn } = useAuth();

  if (!isLoggedIn) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.loginCard}>
            <div className={styles.loginIcon}>
              <FaUser />
            </div>

            <span className={styles.eyebrow}>BUSROUTE · ACCOUNT</span>

            <h1>Login Required</h1>

            <p>Please login to view and manage your account information.</p>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => navigate("/login")}
            >
              Login
              <FaArrowRight />
            </button>
          </div>
        </div>
      </main>
    );
  }

  const firstName = user?.first_name || user?.firstName || "";

  const lastName = user?.last_name || user?.lastName || "";

  const fullName =
    `${firstName} ${lastName}`.trim() ||
    user?.fullName ||
    user?.name ||
    user?.username ||
    "Passenger";

  const username = user?.username || "Not available";

  const email = user?.email || user?.emailAddress || "Not available";

  const mobile =
    user?.mobile || user?.mobileNumber || user?.phone || "Not available";

  const role = user?.role || "user";

  const displayRole =
    String(role).charAt(0).toUpperCase() + String(role).slice(1).toLowerCase();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <section className={styles.pageHeader}>
          <div>
            <span className={styles.eyebrow}>BUSROUTE · ACCOUNT</span>

            <h1>My Account</h1>

            <p className={styles.description}>
              Manage your personal information and account preferences.
            </p>
          </div>

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
          >
            <FaSignOutAlt />
            Logout
          </button>
        </section>

        <section className={styles.profileCard}>
          <div className={styles.profileIdentity}>
            <div className={styles.avatar}>
              {firstName
                ? firstName.charAt(0).toUpperCase()
                : fullName.charAt(0).toUpperCase()}
            </div>

            <div className={styles.identityContent}>
              <span className={styles.profileLabel}>PROFILE</span>

              <h2>{fullName}</h2>

              <p>@{username}</p>

              <span className={styles.roleBadge}>
                <FaCheckCircle />
                {displayRole}
              </span>
            </div>
          </div>
        </section>

        <section className={styles.contentGrid}>
          <div className={styles.infoCard}>
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionEyebrow}>PERSONAL DETAILS</span>

                <h2>Account Information</h2>
              </div>

              <div className={styles.sectionIcon}>
                <FaUser />
              </div>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <FaUser />
                </div>

                <div>
                  <span>Full Name</span>

                  <strong>{fullName}</strong>
                </div>
              </div>

              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <FaUser />
                </div>

                <div>
                  <span>Username</span>

                  <strong>{username}</strong>
                </div>
              </div>

              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <FaPhone />
                </div>

                <div>
                  <span>Mobile Number</span>

                  <strong>{mobile}</strong>
                </div>
              </div>

              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <FaEnvelope />
                </div>

                <div>
                  <span>Email Address</span>

                  <strong>{email}</strong>
                </div>
              </div>
            </div>
          </div>

          <aside className={styles.quickCard}>
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionEyebrow}>QUICK ACCESS</span>

                <h2>Manage Your Account</h2>
              </div>
            </div>

            <button
              type="button"
              className={styles.quickAction}
              onClick={() => navigate("/dashboard")}
            >
              <span className={styles.quickIcon}>
                <FaUser />
              </span>

              <span>
                <strong>Dashboard</strong>

                <small>View your passenger dashboard</small>
              </span>

              <FaArrowRight />
            </button>

            <button
              type="button"
              className={styles.quickAction}
              onClick={() => navigate("/bookings")}
            >
              <span className={styles.quickIcon}>
                <FaTicketAlt />
              </span>

              <span>
                <strong>My Bookings</strong>

                <small>View and manage your tickets</small>
              </span>

              <FaArrowRight />
            </button>

            <button
              type="button"
              className={styles.quickAction}
              onClick={() => navigate("/notifications")}
            >
              <span className={styles.quickIcon}>
                <FaBell />
              </span>

              <span>
                <strong>Notifications</strong>

                <small>Check your latest notifications</small>
              </span>

              <FaArrowRight />
            </button>

            <button
              type="button"
              className={styles.quickAction}
              onClick={() => navigate("/find-buses")}
            >
              <span className={styles.quickIcon}>
                <FaBook />
              </span>

              <span>
                <strong>Book a Bus</strong>

                <small>Search routes and available buses</small>
              </span>

              <FaArrowRight />
            </button>
          </aside>
        </section>

        <section className={styles.accountNotice}>
          <div className={styles.noticeIcon}>
            <FaCheckCircle />
          </div>

          <div>
            <strong>Your account is active</strong>

            <span>
              Your BusRoute account is ready for booking, ticket management, and
              travel notifications.
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
