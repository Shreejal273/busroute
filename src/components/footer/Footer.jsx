import React from "react";
import { Link } from "react-router-dom";
import {
  FaBus,
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
} from "react-icons/fa";

import FooterCss from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={FooterCss.footer}>
      <div className={FooterCss.container}>
        <div className={FooterCss.main}>
          <div className={FooterCss.brand}>
            <Link to="/" className={FooterCss.logo}>
              <span className={FooterCss.logoIcon}>
                <FaBus />
              </span>

              <span>BusRoute</span>
            </Link>

            <p>
              A simple and convenient way to search bus routes, select seats,
              and book your journey.
            </p>

            <div className={FooterCss.socials}>
              <a href="#" aria-label="Facebook">
                <FaFacebookF />
              </a>

              <a href="#" aria-label="Instagram">
                <FaInstagram />
              </a>

              <a href="#" aria-label="Twitter">
                <FaTwitter />
              </a>
            </div>
          </div>

          <div className={FooterCss.column}>
            <h3>Quick Links</h3>

            <Link to="/">Home</Link>
            <Link to="/find-buses">Find Buses</Link>
            <Link to="/trips">My Trips</Link>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact</Link>
          </div>

          <div className={FooterCss.column}>
            <h3>Support</h3>

            <Link to="/contact">Help Center</Link>
            <Link to="/contact">Contact Support</Link>
            <Link to="/about">About BusRoute</Link>
          </div>

          <div className={FooterCss.column}>
            <h3>Contact</h3>

            <div className={FooterCss.contactItem}>
              <FaMapMarkerAlt />
              <span>Kathmandu, Nepal</span>
            </div>

            <div className={FooterCss.contactItem}>
              <FaPhone />
              <span>+977 98XXXXXXXX</span>
            </div>

            <div className={FooterCss.contactItem}>
              <FaEnvelope />
              <span>support@busroute.com</span>
            </div>
          </div>
        </div>

        <div className={FooterCss.bottom}>
          <p>© {new Date().getFullYear()} BusRoute. All rights reserved.</p>

          <div className={FooterCss.bottomLinks}>
            <Link to="/about">Privacy Policy</Link>
            <Link to="/about">Terms & Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
