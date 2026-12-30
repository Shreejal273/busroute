import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  FaIdCard,
  FaSignOutAlt,
  FaTachometerAlt,
  FaRoute,
  FaLock,
  FaTimes,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext.jsx";
import styles from "./Driver.module.css";
import profileStyles from "./DriverProfile.module.css";

export default function DriverProfile() {
  const { user, token, isLoggedIn, logout } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!isLoggedIn || user?.role !== "driver") return;

    let active = true;

    const loadProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "http://localhost:5000/api/driver/profile",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile");
        }

        if (active) {
          setProfile(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [isLoggedIn, token, user?.role]);

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "driver") {
    return <Navigate to="/dashboard" replace />;
  }

  const fields = profile
    ? [
        ["First name", profile.first_name],
        ["Last name", profile.last_name],
        ["Username", profile.username],
        ["Email address", profile.email],
        ["Mobile number", profile.mobile],
        ["License number", profile.license_number],
        ["License expiry", profile.license_expiry],
        ["Employment status", profile.employment_status],
      ]
    : [];

  const openPasswordModal = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setSuccessMessage("");
    setShowPasswords(false);
    setShowPasswordModal(true);
  };

  const closePasswordModal = () => {
    if (passwordLoading) return;

    setShowPasswordModal(false);
    setPasswordError("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswords(false);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setSuccessMessage("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from your current password.",
      );
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await fetch("http://localhost:5000/api/auth/password", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to change password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordModal(false);
      setSuccessMessage("Password changed successfully.");
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <h2>BusRoute</h2>
          <span>DRIVER</span>
        </div>

        <nav className={styles.navigation}>
          <Link to="/driver" className={styles.navLink}>
            <FaTachometerAlt /> <span> Dashboard</span>
          </Link>

          <div className={styles.sectionTitle}>OPERATIONS</div>

          <Link to="/driver/trips" className={styles.navLink}>
            <FaRoute /> <span> My Trips</span>
          </Link>

          <div className={styles.sectionTitle}>DRIVER</div>

          <Link
            to="/driver/profile"
            className={`${styles.navLink} ${styles.active}`}
          >
            <FaIdCard /> <span> My Profile</span>
          </Link>
        </nav>

        <button className={styles.logoutButton} onClick={logout}>
          <FaSignOutAlt /> <span>Logout</span>
        </button>
      </aside>

      <main className={`${styles.main} ${profileStyles.main}`}>
        <header className={styles.header}>
          <div>
            <span className={styles.headerLabel}>BUSROUTE DRIVER</span>
            <h1>My Profile</h1>
          </div>
        </header>

        <section className={profileStyles.content}>
          <div className={profileStyles.profileHeader}>
            <div>
              <h2>Personal and license information</h2>
              <p>View your personal and employment details.</p>
            </div>

            <button
              type="button"
              className={profileStyles.passwordButton}
              onClick={openPasswordModal}
            >
              <FaLock />
              Change Password
            </button>
          </div>

          {loading && <p>Loading profile...</p>}

          {error && (
            <p className={profileStyles.errorMessage} role="alert">
              {error}
            </p>
          )}

          {successMessage && (
            <p className={profileStyles.successMessage} role="status">
              {successMessage}
            </p>
          )}

          {!loading && profile && (
            <>
              <div className={profileStyles.grid}>
                {fields.map(([label, value]) => (
                  <div className={profileStyles.field} key={label}>
                    <span>{label}</span>
                    <strong>{value || "Not provided"}</strong>
                  </div>
                ))}
              </div>

              <p className={profileStyles.adminNotice}>
                To update your personal or license information, please contact
                your administrator.
              </p>
            </>
          )}
        </section>
      </main>

      {showPasswordModal && (
        <div
          className={profileStyles.modalOverlay}
          onClick={closePasswordModal}
        >
          <section
            className={profileStyles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="driver-password-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={profileStyles.modalHeader}>
              <div>
                <h2 id="driver-password-title">Change Password</h2>
                <p>
                  Enter your current password and choose a new secure password.
                </p>
              </div>

              <button
                type="button"
                className={profileStyles.closeButton}
                onClick={closePasswordModal}
                aria-label="Close popup"
                disabled={passwordLoading}
              >
                <FaTimes />
              </button>
            </div>

            <form
              className={profileStyles.passwordForm}
              onSubmit={handlePasswordChange}
            >
              {passwordError && (
                <p className={profileStyles.errorMessage} role="alert">
                  {passwordError}
                </p>
              )}

              <label>
                Current password
                <input
                  type={showPasswords ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  required
                />
              </label>

              <label>
                New password
                <input
                  type={showPasswords ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>

              <label>
                Confirm new password
                <input
                  type={showPasswords ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>

              <button
                type="button"
                className={profileStyles.showPasswordButton}
                onClick={() => setShowPasswords(!showPasswords)}
              >
                {showPasswords ? <FaEyeSlash /> : <FaEye />}
                {showPasswords ? "Hide passwords" : "Show passwords"}
              </button>

              <div className={profileStyles.modalActions}>
                <button
                  type="button"
                  className={profileStyles.cancelButton}
                  onClick={closePasswordModal}
                  disabled={passwordLoading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={profileStyles.saveButton}
                  disabled={passwordLoading}
                >
                  <FaLock />
                  {passwordLoading ? "Changing..." : "Change Password"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
