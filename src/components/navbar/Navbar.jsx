import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  FaBus,
  FaHome,
  FaInfoCircle,
  FaSignInAlt,
  FaUserPlus,
  FaSignOutAlt,
  FaUser,
} from "react-icons/fa";

import { useAuth } from "../../context/AuthContext";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();

  const navClass = ({ isActive }) =>
    isActive ? styles.activeLink : styles.link;

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <nav className={styles.navbar}>
      <div className={styles.navigation}>
        <NavLink to="/" className={navClass}>
          <FaHome />
          <span>Home</span>
        </NavLink>

        <NavLink to="/find-buses" className={navClass}>
          <FaBus />
          <span>Find Buses</span>
        </NavLink>

        <NavLink to="/about" className={navClass}>
          <FaInfoCircle />
          <span>About</span>
        </NavLink>

        <NavLink to="/contact" className={navClass}>
          <span>Contact</span>
        </NavLink>
      </div>

      <div className={styles.authButtons}>
        {isLoggedIn && user ? (
          <>
            <span className={styles.link}>
              <FaUser />
              <span>{user.username || user.name || "Account"}</span>
            </span>

            <button
              type="button"
              className={styles.loginButton}
              onClick={handleLogout}
            >
              <FaSignOutAlt />
              <span>Logout</span>
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={styles.loginButton}>
              <FaSignInAlt />
              <span>Login</span>
            </NavLink>

            <NavLink to="/register" className={styles.registerButton}>
              <FaUserPlus />
              <span>Register</span>
            </NavLink>
          </>
        )}
      </div>
    </nav>
  );
}
