import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBell,
  FaBook,
  FaCheckCircle,
  FaEnvelope,
  FaEye,
  FaEyeSlash,
  FaLock,
  FaPen,
  FaPhone,
  FaSignOutAlt,
  FaTicketAlt,
  FaTimes,
  FaUser,
} from "react-icons/fa";

import styles from "./Account.module.css";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = "http://localhost:5000/api";

export default function Account() {
  const navigate = useNavigate();

  const { user, token, logout, isLoggedIn, updateUser } = useAuth();

  const [activeForm, setActiveForm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [profileData, setProfileData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    mobile: "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const togglePasswordVisibility = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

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

  const openProfileForm = () => {
    setProfileData({
      first_name: firstName,
      last_name: lastName,
      email: email === "Not available" ? "" : email,
      mobile: mobile === "Not available" ? "" : mobile,
    });

    setError("");
    setSuccess("");
    setActiveForm("profile");
  };

  const openPasswordForm = () => {
    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });

    setShowPasswords({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });

    setError("");
    setSuccess("");
    setActiveForm("password");
  };

  const closeForm = () => {
    if (loading) return;

    setActiveForm("");
    setError("");
    setSuccess("");

    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });

    setShowPasswords({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });
  };

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setProfileData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPasswordData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !profileData.first_name.trim() ||
      !profileData.last_name.trim() ||
      !profileData.email.trim() ||
      !profileData.mobile.trim()
    ) {
      setError("All fields are required.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to update profile.");
        return;
      }

      updateUser(data.user);

      setActiveForm("");
      setSuccess("Profile updated successfully.");
    } catch (error) {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmPassword
    ) {
      setError("All password fields are required.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(passwordData),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to change password.");
        return;
      }

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setShowPasswords({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });

      setActiveForm("");
      setSuccess("Password changed successfully.");
    } catch (error) {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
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

        {success && (
          <div role="status" className={styles.successMessage}>
            <FaCheckCircle />
            <span>{success}</span>
          </div>
        )}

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

            <div className={styles.accountActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={openProfileForm}
                disabled={loading}
              >
                <FaPen />
                Edit Profile
              </button>

              <button
                type="button"
                className={styles.secondaryButton}
                onClick={openPasswordForm}
                disabled={loading}
              >
                <FaLock />
                Change Password
              </button>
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

        {activeForm && (
          <div className={styles.modalOverlay} onClick={closeForm}>
            <section
              className={styles.formCard}
              role="dialog"
              aria-modal="true"
              aria-label={
                activeForm === "profile" ? "Edit Profile" : "Change Password"
              }
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  closeForm();
                }
              }}
            >
              <div className={styles.sectionHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>
                    ACCOUNT SETTINGS
                  </span>

                  <h2>
                    {activeForm === "profile"
                      ? "Edit Profile"
                      : "Change Password"}
                  </h2>
                </div>

                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={closeForm}
                  disabled={loading}
                  aria-label="Close form"
                >
                  <FaTimes />
                </button>
              </div>

              {error && (
                <div role="alert" className={styles.errorMessage}>
                  {error}
                </div>
              )}

              {activeForm === "profile" && (
                <form
                  className={styles.accountForm}
                  onSubmit={handleProfileSubmit}
                >
                  <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                      <label htmlFor="first_name">First Name</label>

                      <input
                        id="first_name"
                        name="first_name"
                        type="text"
                        value={profileData.first_name}
                        onChange={handleProfileChange}
                        placeholder="Enter first name"
                        autoComplete="given-name"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="last_name">Last Name</label>

                      <input
                        id="last_name"
                        name="last_name"
                        type="text"
                        value={profileData.last_name}
                        onChange={handleProfileChange}
                        placeholder="Enter last name"
                        autoComplete="family-name"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="email">Email Address</label>

                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={profileData.email}
                        onChange={handleProfileChange}
                        placeholder="Enter email address"
                        autoComplete="email"
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="mobile">Mobile Number</label>

                      <input
                        id="mobile"
                        name="mobile"
                        type="tel"
                        value={profileData.mobile}
                        onChange={handleProfileChange}
                        placeholder="Enter mobile number"
                        autoComplete="tel"
                        required
                      />
                    </div>
                  </div>

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={closeForm}
                      disabled={loading}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className={styles.primaryButton}
                      disabled={loading}
                    >
                      <FaCheckCircle />
                      {loading ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}

              {activeForm === "password" && (
                <form
                  className={styles.accountForm}
                  onSubmit={handlePasswordSubmit}
                >
                  <div className={styles.passwordGrid}>
                    <div className={styles.formGroup}>
                      <label htmlFor="currentPassword">Current Password</label>

                      <div className={styles.passwordInputWrapper}>
                        <input
                          id="currentPassword"
                          name="currentPassword"
                          type={
                            showPasswords.currentPassword ? "text" : "password"
                          }
                          value={passwordData.currentPassword}
                          onChange={handlePasswordChange}
                          placeholder="Enter current password"
                          autoComplete="current-password"
                          required
                        />

                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() =>
                            togglePasswordVisibility("currentPassword")
                          }
                          aria-label={
                            showPasswords.currentPassword
                              ? "Hide current password"
                              : "Show current password"
                          }
                        >
                          {showPasswords.currentPassword ? (
                            <FaEyeSlash />
                          ) : (
                            <FaEye />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="newPassword">New Password</label>

                      <div className={styles.passwordInputWrapper}>
                        <input
                          id="newPassword"
                          name="newPassword"
                          type={showPasswords.newPassword ? "text" : "password"}
                          value={passwordData.newPassword}
                          onChange={handlePasswordChange}
                          placeholder="Enter new password"
                          autoComplete="new-password"
                          required
                        />

                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() =>
                            togglePasswordVisibility("newPassword")
                          }
                          aria-label={
                            showPasswords.newPassword
                              ? "Hide new password"
                              : "Show new password"
                          }
                        >
                          {showPasswords.newPassword ? (
                            <FaEyeSlash />
                          ) : (
                            <FaEye />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="confirmPassword">
                        Confirm New Password
                      </label>

                      <div className={styles.passwordInputWrapper}>
                        <input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={
                            showPasswords.confirmPassword ? "text" : "password"
                          }
                          value={passwordData.confirmPassword}
                          onChange={handlePasswordChange}
                          placeholder="Confirm new password"
                          autoComplete="new-password"
                          required
                        />

                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() =>
                            togglePasswordVisibility("confirmPassword")
                          }
                          aria-label={
                            showPasswords.confirmPassword
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                        >
                          {showPasswords.confirmPassword ? (
                            <FaEyeSlash />
                          ) : (
                            <FaEye />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className={styles.passwordHint}>
                    Password must contain at least 8 characters, including
                    uppercase and lowercase letters, a number and a special
                    character.
                  </div>

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={closeForm}
                      disabled={loading}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className={styles.primaryButton}
                      disabled={loading}
                    >
                      <FaLock />
                      {loading ? "Updating..." : "Change Password"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}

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
