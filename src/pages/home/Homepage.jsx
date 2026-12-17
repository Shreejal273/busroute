import React from "react";
import { useNavigate } from "react-router-dom";

import {
  FaArrowRight,
  FaBus,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaMapMarkerAlt,
  FaMobileAlt,
  FaQrcode,
  FaRoute,
  FaShieldAlt,
  FaTicketAlt,
} from "react-icons/fa";

import Banner from "./Banner";

import PokharaImage from "../../assets/images/routes/pokhara.jpg";
import ChitwanImage from "../../assets/images/routes/chitwan.jpg";
import ButwalImage from "../../assets/images/routes/butwal.png";
import LumbiniImage from "../../assets/images/routes/lumbini.png";
import WhyRouteImage from "../../assets/images/whyroute.png";

import Homepagecss from "./Homepage.module.css";

export default function Homepage() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <FaShieldAlt />,
      title: "Safe & Reliable",
      text: "Trusted bus operators",
    },
    {
      icon: <FaTicketAlt />,
      title: "Digital Tickets",
      text: "Easy e-ticket access",
    },
    {
      icon: <FaBus />,
      title: "Choose Your Seat",
      text: "Select your preferred seat",
    },
    {
      icon: <FaMapMarkerAlt />,
      title: "Live Tracking",
      text: "Know your bus location",
    },
  ];

  const popularRoutes = [
    {
      from: "Kathmandu",
      to: "Pokhara",
      distance: "200 km",
      duration: "7–9 hrs",
      fare: "Rs. 1,400",
      type: "Tourist / Deluxe",
      image: PokharaImage,
    },
    {
      from: "Kathmandu",
      to: "Chitwan",
      distance: "150 km",
      duration: "5–6 hrs",
      fare: "Rs. 1,100",
      type: "Tourist / Deluxe",
      image: ChitwanImage,
    },
    {
      from: "Kathmandu",
      to: "Butwal",
      distance: "250 km",
      duration: "7–9 hrs",
      fare: "Rs. 1,650",
      type: "Deluxe / Sofa",
      image: ButwalImage,
    },
    {
      from: "Kathmandu",
      to: "Lumbini",
      distance: "280 km",
      duration: "8–10 hrs",
      fare: "Rs. 1,800",
      type: "Tourist / Deluxe",
      image: LumbiniImage,
    },
  ];

  const whyFeatures = [
    {
      icon: <FaCheckCircle />,
      title: "Easy Bus Search",
      text: "Find buses by departure, destination, and travel date.",
    },
    {
      icon: <FaTicketAlt />,
      title: "Simple Booking",
      text: "Choose your bus and preferred seat in just a few steps.",
    },
    {
      icon: <FaQrcode />,
      title: "Digital E-Tickets",
      text: "Receive a QR-based ticket that is easy to access and verify.",
    },
    {
      icon: <FaMapMarkerAlt />,
      title: "Real-Time Tracking",
      text: "Follow your bus location and stay informed during your journey.",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: <FaRoute />,
      title: "Search Your Route",
      text: "Enter your departure city, destination, and travel date.",
    },
    {
      number: "02",
      icon: <FaBus />,
      title: "Choose Your Bus",
      text: "Compare available buses, schedules, fares, and facilities.",
    },
    {
      number: "03",
      icon: <FaTicketAlt />,
      title: "Select Your Seat",
      text: "View real-time seat availability and choose your preferred seat.",
    },
    {
      number: "04",
      icon: <FaQrcode />,
      title: "Get Your Ticket",
      text: "Complete your booking and receive your digital QR ticket.",
    },
  ];

  return (
    <div className={Homepagecss.homepage}>
      <Banner />

      <section className={Homepagecss.features}>
        {features.map((feature, index) => (
          <div className={Homepagecss.featureItem} key={index}>
            <div className={Homepagecss.featureIcon}>{feature.icon}</div>

            <div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className={Homepagecss.routesSection}>
        <div className={Homepagecss.routesContainer}>
          <div className={Homepagecss.routesIntro}>
            <span>POPULAR ROUTES</span>

            <h2>
              Top
              <br />
              Destinations
            </h2>

            <p>
              Explore popular bus routes across Nepal and find a journey that
              fits your plans.
            </p>

            <button
              type="button"
              className={Homepagecss.outlineButton}
              onClick={() => navigate("/find-buses")}
            >
              View all routes
              <FaArrowRight />
            </button>
          </div>

          <div className={Homepagecss.routeGrid}>
            {popularRoutes.map((route, index) => (
              <article className={Homepagecss.routeCard} key={index}>
                <div className={Homepagecss.routeImage}>
                  <img
                    src={route.image}
                    alt={`${route.from} to ${route.to} bus route`}
                  />

                  <span className={Homepagecss.routeTag}>POPULAR ROUTE</span>
                </div>

                <div className={Homepagecss.routeInfo}>
                  <div className={Homepagecss.routeTitle}>
                    <div>
                      <span className={Homepagecss.routeLabel}>
                        BUS JOURNEY
                      </span>

                      <h3>
                        {route.from} → {route.to}
                      </h3>
                    </div>

                    <FaArrowRight className={Homepagecss.routeArrow} />
                  </div>

                  <div className={Homepagecss.routeMeta}>
                    <span>
                      <FaMapMarkerAlt />
                      {route.distance}
                    </span>

                    <span>
                      <FaClock />
                      {route.duration}
                    </span>

                    <span>
                      <FaBus />
                      {route.type}
                    </span>
                  </div>

                  <div className={Homepagecss.routeBottom}>
                    <div>
                      <span>Starting from</span>
                      <strong>{route.fare}</strong>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigate("/find-buses", {
                          state: {
                            from: route.from,
                            to: route.to,
                          },
                        })
                      }
                    >
                      View Buses
                      <FaArrowRight />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={Homepagecss.whySection}>
        <div className={Homepagecss.whyContainer}>
          <div className={Homepagecss.whyIntro}>
            <span>WHY BUSROUTE</span>

            <h2>More Than a Bus Ticket</h2>

            <p>
              BusRoute brings the important parts of your bus journey together
              in one simple platform.
            </p>
          </div>

          <div className={Homepagecss.whyFeatures}>
            {whyFeatures.map((item, index) => (
              <div className={Homepagecss.whyItem} key={index}>
                <div className={Homepagecss.smallIcon}>{item.icon}</div>

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className={Homepagecss.whyImage}>
            <img src={WhyRouteImage} alt="Bus travelling through Nepal" />
          </div>
        </div>
      </section>

      <section className={Homepagecss.howSection}>
        <div className={Homepagecss.howContainer}>
          <div className={Homepagecss.howIntro}>
            <span>HOW IT WORKS</span>

            <h2>Your Journey in 4 Steps</h2>

            <p>
              From finding the right bus to receiving your ticket, BusRoute
              keeps the booking process simple.
            </p>
          </div>

          <div className={Homepagecss.steps}>
            {steps.map((step, index) => (
              <div className={Homepagecss.step} key={index}>
                <div className={Homepagecss.stepNumber}>{step.number}</div>

                {step.icon}

                <h3>{step.title}</h3>

                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={Homepagecss.ctaSection}>
        <div className={Homepagecss.ctaOverlay}></div>

        <div className={Homepagecss.ctaContent}>
          <span>READY TO TRAVEL?</span>

          <h2>Your next journey starts here.</h2>

          <p>
            Search available buses, compare schedules, choose your seat, and
            book your journey.
          </p>

          <button type="button" onClick={() => navigate("/find-buses")}>
            Find Buses
            <FaArrowRight />
          </button>
        </div>
      </section>
    </div>
  );
}
