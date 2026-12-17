import { NavLink } from "react-router-dom";
import {
  FaBars,
  FaBus,
  FaHome,
  FaInfoCircle,
  FaSignInAlt,
  FaTimes,
  FaUserPlus,
} from "react-icons/fa";
import { useState } from "react";

import styles from "./PublicNavbar.module.css";

export default function PublicNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  const navClass = ({ isActive }) =>
    isActive ? styles.activeLink : styles.link;

  return (
    <nav className={styles.navbar}>
      <div className={styles.desktopNavigation}>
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
        <NavLink to="/login" className={styles.loginButton}>
          <FaSignInAlt />
          <span>Login</span>
        </NavLink>

        <NavLink to="/register" className={styles.registerButton}>
          <FaUserPlus />
          <span>Register</span>
        </NavLink>
      </div>

      <button
        type="button"
        className={styles.mobileMenuButton}
        onClick={() => setIsMenuOpen((current) => !current)}
        aria-label="Toggle navigation"
      >
        {isMenuOpen ? <FaTimes /> : <FaBars />}
      </button>

      {isMenuOpen && (
        <div className={styles.mobileMenu}>
          <div className={styles.mobileLinks}>
            <NavLink to="/" className={navClass} onClick={closeMenu}>
              <FaHome />
              <span>Home</span>
            </NavLink>

            <NavLink to="/find-buses" className={navClass} onClick={closeMenu}>
              <FaBus />
              <span>Find Buses</span>
            </NavLink>

            <NavLink to="/about" className={navClass} onClick={closeMenu}>
              <FaInfoCircle />
              <span>About</span>
            </NavLink>

            <NavLink to="/contact" className={navClass} onClick={closeMenu}>
              <span>Contact</span>
            </NavLink>
          </div>

          <div className={styles.mobileAuth}>
            <NavLink
              to="/login"
              className={styles.mobileLogin}
              onClick={closeMenu}
            >
              <FaSignInAlt />
              <span>Login</span>
            </NavLink>

            <NavLink
              to="/register"
              className={styles.mobileRegister}
              onClick={closeMenu}
            >
              <FaUserPlus />
              <span>Create Account</span>
            </NavLink>
          </div>
        </div>
      )}
    </nav>
  );
}
