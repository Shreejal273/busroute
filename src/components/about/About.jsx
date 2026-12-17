import React from "react";
import { Link } from "react-router-dom";
import AboutCss from "./About.module.css";
import aboutimg1 from "../../assets/images/about-img1.jpeg";

export default function About() {
  return (
    <main className={AboutCss.aboutPage}>
      {/* Hero Section */}
      <section className={AboutCss.hero}>
        <div className={AboutCss.heroContent}>
          <span className={AboutCss.badge}>ABOUT BUSROUTE</span>

          <h1>Making everyday travel easier.</h1>

          <p>
            BusRoute helps passengers find routes, discover bus schedules, plan
            journeys, and travel around the city with confidence.
          </p>

          <Link to="/find-buses" className={AboutCss.heroButton}>
            Explore Routes →
          </Link>
        </div>
      </section>

      {/* About Introduction */}
      <section className={AboutCss.introduction}>
        <div className={AboutCss.container}>
          <div className={AboutCss.introImage}>
            <div className={AboutCss.busIllustration}>
              <img src={aboutimg1} alt="bus" />
            </div>
          </div>

          <div className={AboutCss.introContent}>
            <span className={AboutCss.sectionTag}>WHO WE ARE</span>

            <h2>Your journey starts with the right route.</h2>

            <p>
              Getting around a busy city shouldn't be complicated. BusRoute was
              created to make public transportation easier to understand and
              more convenient to use.
            </p>

            <p>
              Whether you're commuting to work, heading to college, visiting a
              new place, or simply looking for the fastest way home, our
              platform helps you find useful transportation information in one
              place.
            </p>

            <div className={AboutCss.features}>
              <div>
                <span>✓</span>
                <p>Simple route discovery</p>
              </div>

              <div>
                <span>✓</span>
                <p>Easy-to-understand schedules</p>
              </div>

              <div>
                <span>✓</span>
                <p>Reliable journey information</p>
              </div>

              <div>
                <span>✓</span>
                <p>Designed for everyday travelers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className={AboutCss.mission}>
        <div className={AboutCss.container}>
          <div className={AboutCss.missionContent}>
            <span className={AboutCss.sectionTag}>OUR MISSION</span>

            <h2>Better information. Better journeys.</h2>

            <p>
              Our mission is to make public transportation more accessible by
              providing clear, useful, and easy-to-use information for every
              passenger.
            </p>

            <p>
              We believe technology can remove the confusion from everyday
              travel and help people spend less time figuring out where to go
              and more time getting there.
            </p>
          </div>

          <div className={AboutCss.missionStats}>
            <div className={AboutCss.stat}>
              <strong>24/7</strong>
              <span>Route Access</span>
            </div>

            <div className={AboutCss.stat}>
              <strong>100+</strong>
              <span>Routes</span>
            </div>

            <div className={AboutCss.stat}>
              <strong>10K+</strong>
              <span>Travelers</span>
            </div>

            <div className={AboutCss.stat}>
              <strong>1</strong>
              <span>Simple Platform</span>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className={AboutCss.values}>
        <div className={AboutCss.container}>
          <div className={AboutCss.sectionHeader}>
            <span className={AboutCss.sectionTag}>WHAT WE VALUE</span>

            <h2>Built around passengers</h2>

            <p>
              Everything we build is focused on making transportation simpler
              and more useful for the people who depend on it.
            </p>
          </div>

          <div className={AboutCss.valueGrid}>
            <div className={AboutCss.valueCard}>
              <div className={AboutCss.valueIcon}>🧭</div>

              <h3>Easy Navigation</h3>

              <p>
                Find routes and destinations without complicated transportation
                maps.
              </p>
            </div>

            <div className={AboutCss.valueCard}>
              <div className={AboutCss.valueIcon}>⚡</div>

              <h3>Simple & Fast</h3>

              <p>
                Get the transportation information you need without wasting
                time.
              </p>
            </div>

            <div className={AboutCss.valueCard}>
              <div className={AboutCss.valueIcon}>🤝</div>

              <h3>Passenger First</h3>

              <p>
                We design our experience around the needs of everyday travelers.
              </p>
            </div>

            <div className={AboutCss.valueCard}>
              <div className={AboutCss.valueIcon}>🌱</div>

              <h3>Better Cities</h3>

              <p>
                We support convenient public transportation and more sustainable
                urban mobility.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={AboutCss.cta}>
        <div className={AboutCss.ctaContent}>
          <h2>Ready to plan your next journey?</h2>

          <p>Find a route and start your journey with BusRoute.</p>

          <div className={AboutCss.ctaButtons}>
            <Link to="/find-buses" className={AboutCss.primaryButton}>
              Find a Route
            </Link>

            <Link to="/contact" className={AboutCss.secondaryButton}>
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
