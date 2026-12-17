import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import {
  FaTachometerAlt,
  FaBus,
  FaRoute,
  FaCalendarAlt,
  FaTicketAlt,
  FaUsers,
  FaUserTie,
  FaChartBar,
  FaBell,
  FaMapMarkedAlt,
  FaSignOutAlt,
} from "react-icons/fa";

import styles from "./AdminLayout.module.css";

export default function AdminLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();

    navigate("/login", { replace: true });
  };

  const navClass = ({ isActive }) =>
    `${styles.navLink} ${isActive ? styles.active : ""}`;

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <h2>BusRoute</h2>
          <span>ADMIN</span>
        </div>

        <nav className={styles.navigation}>
          <NavLink to="/admin" end className={navClass}>
            <FaTachometerAlt />
            <span>Dashboard</span>
          </NavLink>

          <div className={styles.sectionTitle}>OPERATIONS</div>

          <NavLink to="/admin/buses" className={navClass}>
            <FaBus />
            <span>Buses</span>
          </NavLink>

          <NavLink to="/admin/routes" className={navClass}>
            <FaRoute />
            <span>Routes</span>
          </NavLink>

          <NavLink to="/admin/stop-locations" className={navClass}>
            <FaMapMarkedAlt />
            <span>Stop Locations</span>
          </NavLink>

          <NavLink to="/admin/schedules" className={navClass}>
            <FaCalendarAlt />
            <span>Schedules</span>
          </NavLink>

          <NavLink to="/admin/bookings" className={navClass}>
            <FaTicketAlt />
            <span>Bookings</span>
          </NavLink>

          <div className={styles.sectionTitle}>MANAGEMENT</div>

          <NavLink to="/admin/users" className={navClass}>
            <FaUsers />
            <span>Users</span>
          </NavLink>

          <NavLink to="/admin/drivers" className={navClass}>
            <FaUserTie />
            <span>Drivers</span>
          </NavLink>

          <div className={styles.sectionTitle}>ANALYTICS</div>

          <NavLink to="/admin/reports" className={navClass}>
            <FaChartBar />
            <span>Reports</span>
          </NavLink>

          <div className={styles.sectionTitle}>SYSTEM</div>

          <NavLink to="/admin/notifications" className={navClass}>
            <FaBell />
            <span>Notifications</span>
          </NavLink>

          <NavLink to="/admin/tracking" className={navClass}>
            <FaMapMarkedAlt />
            <span>Tracking</span>
          </NavLink>
        </nav>

        <button
          type="button"
          className={styles.logoutButton}
          onClick={handleLogout}
        >
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </aside>

      <div className={styles.main}>
        <header className={styles.header}>
          <div>
            <span className={styles.headerLabel}>BUSROUTE ADMIN</span>
            <h1>Administration</h1>
          </div>

          <div className={styles.adminUser}>Admin</div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
