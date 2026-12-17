import React from "react";
import { FaMapMarkerAlt } from "react-icons/fa";
import styles from "./Tracking.module.css";

export default function Tracking() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <span className={styles.eyebrow}>BUSROUTE · TRACKING</span>

        <h1>Track Your Bus</h1>

        <p className={styles.description}>
          Track your active journey and view your current trip information.
        </p>

        <div className={styles.card}>
          <FaMapMarkerAlt className={styles.icon} />

          <h2>No Active Trip</h2>

          <p>
            Your bus location and trip status will appear here when you have an
            active booking.
          </p>
        </div>
      </div>
    </div>
  );
}
