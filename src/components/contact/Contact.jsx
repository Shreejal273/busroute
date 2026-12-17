import { useState } from "react";
import { Link } from "react-router-dom";
import ContactCss from "./Contact.module.css";

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    route: "",
    message: "",
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    const nameRegex = /^[A-Za-z\s]+$/;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const phoneRegex = /^(?:\+977[-\s]?)?(?:98|97|96)\d{8}$/;

    const routeRegex = /^RT-\d{3}$/i;

    if (!formData.name.trim()) {
      newErrors.name = "Full name is required.";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters.";
    } else if (formData.name.trim().length > 50) {
      newErrors.name = "Name cannot exceed 50 characters.";
    } else if (!nameRegex.test(formData.name.trim())) {
      newErrors.name = "Name can contain letters and spaces only.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (formData.phone.trim()) {
      const cleanPhone = formData.phone.trim().replace(/[\s-]/g, "");

      if (!phoneRegex.test(cleanPhone)) {
        newErrors.phone = "Enter a valid Nepal mobile number.";
      }
    }

    if (formData.route.trim()) {
      if (!routeRegex.test(formData.route.trim())) {
        newErrors.route = "Route must be in format RT-101.";
      }
    }

    if (!formData.subject) {
      newErrors.subject = "Please select a subject.";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required.";
    } else if (formData.message.trim().length < 10) {
      newErrors.message = "Message must be at least 10 characters.";
    } else if (formData.message.trim().length > 500) {
      newErrors.message = "Message cannot exceed 500 characters.";
    }

    return newErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitted(false);
      return;
    }

    console.log("Contact Form:", formData);

    setErrors({});
    setSubmitted(true);

    setFormData({
      name: "",
      email: "",
      phone: "",
      subject: "",
      route: "",
      message: "",
    });
  };

  const handleSendAnother = () => {
    setSubmitted(false);
    setErrors({});
  };

  return (
    <main className={ContactCss.contactPage}>
      <section className={ContactCss.hero}>
        <div className={ContactCss.heroContent}>
          <span className={ContactCss.badge}>BUSROUTE SUPPORT</span>

          <h1>How can we help you?</h1>

          <p>
            Have a question about routes, schedules, tickets, or your journey?
            Our support team is here to help you travel with confidence.
          </p>
        </div>
      </section>

      <section className={ContactCss.contactSection}>
        <div className={ContactCss.container}>
          <div className={ContactCss.info}>
            <span className={ContactCss.sectionTag}>GET IN TOUCH</span>

            <h2>Contact BusRoute</h2>

            <p>
              Whether you need help finding a route, reporting a problem, or
              asking about a booking, send us a message and we'll get back to
              you.
            </p>

            <div className={ContactCss.infoList}>
              <div className={ContactCss.infoItem}>
                <div className={ContactCss.icon}>📍</div>

                <div>
                  <h3>Our Office</h3>
                  <p>Kathmandu, Nepal</p>
                </div>
              </div>

              <div className={ContactCss.infoItem}>
                <div className={ContactCss.icon}>📞</div>

                <div>
                  <h3>Phone</h3>
                  <p>+977 9800000000</p>
                </div>
              </div>

              <div className={ContactCss.infoItem}>
                <div className={ContactCss.icon}>✉️</div>

                <div>
                  <h3>Email</h3>
                  <p>support@busroute.com</p>
                </div>
              </div>

              <div className={ContactCss.infoItem}>
                <div className={ContactCss.icon}>🕐</div>

                <div>
                  <h3>Support Hours</h3>

                  <p>Sunday – Friday, 6:00 AM – 10:00 PM</p>
                </div>
              </div>
            </div>

            <div className={ContactCss.emergency}>
              <h3>🚨 Emergency?</h3>

              <p>
                For immediate transportation emergencies, please contact the
                appropriate local emergency service.
              </p>
            </div>
          </div>

          <div className={ContactCss.formCard}>
            {!submitted ? (
              <>
                <h2>Send us a message</h2>

                <form onSubmit={handleSubmit} noValidate>
                  <div className={ContactCss.row}>
                    <div className={ContactCss.formGroup}>
                      <label htmlFor="name">Full Name</label>

                      <input
                        type="text"
                        id="name"
                        name="name"
                        placeholder="Your name"
                        value={formData.name}
                        onChange={handleChange}
                        className={errors.name ? ContactCss.inputError : ""}
                      />

                      {errors.name && (
                        <span className={ContactCss.error}>{errors.name}</span>
                      )}
                    </div>

                    <div className={ContactCss.formGroup}>
                      <label htmlFor="email">Email</label>

                      <input
                        type="email"
                        id="email"
                        name="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        className={errors.email ? ContactCss.inputError : ""}
                      />

                      {errors.email && (
                        <span className={ContactCss.error}>{errors.email}</span>
                      )}
                    </div>
                  </div>

                  <div className={ContactCss.row}>
                    <div className={ContactCss.formGroup}>
                      <label htmlFor="phone">Phone Number</label>

                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        placeholder="+977 98XXXXXXXX"
                        value={formData.phone}
                        onChange={handleChange}
                        className={errors.phone ? ContactCss.inputError : ""}
                      />

                      {errors.phone && (
                        <span className={ContactCss.error}>{errors.phone}</span>
                      )}
                    </div>

                    <div className={ContactCss.formGroup}>
                      <label htmlFor="route">Route Number</label>

                      <input
                        type="text"
                        id="route"
                        name="route"
                        placeholder="e.g. RT-101"
                        value={formData.route}
                        onChange={handleChange}
                        className={errors.route ? ContactCss.inputError : ""}
                      />

                      {errors.route && (
                        <span className={ContactCss.error}>{errors.route}</span>
                      )}
                    </div>
                  </div>

                  <div className={ContactCss.formGroup}>
                    <label htmlFor="subject">Subject</label>

                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      className={errors.subject ? ContactCss.inputError : ""}
                    >
                      <option value="">Select a subject</option>

                      <option value="route">Route Information</option>

                      <option value="schedule">Bus Schedule</option>

                      <option value="booking">Booking / Ticket</option>

                      <option value="lost">Lost & Found</option>

                      <option value="complaint">Complaint</option>

                      <option value="feedback">Feedback</option>

                      <option value="other">Other</option>
                    </select>

                    {errors.subject && (
                      <span className={ContactCss.error}>{errors.subject}</span>
                    )}
                  </div>

                  <div className={ContactCss.formGroup}>
                    <label htmlFor="message">Message</label>

                    <textarea
                      id="message"
                      name="message"
                      rows="6"
                      placeholder="Tell us how we can help..."
                      value={formData.message}
                      onChange={handleChange}
                      className={errors.message ? ContactCss.inputError : ""}
                    />

                    <div className={ContactCss.messageFooter}>
                      {errors.message ? (
                        <span className={ContactCss.error}>
                          {errors.message}
                        </span>
                      ) : (
                        <span>Minimum 10 characters</span>
                      )}

                      <span>{formData.message.length}/500</span>
                    </div>
                  </div>

                  <button type="submit" className={ContactCss.submitBtn}>
                    Send Message
                    <span>→</span>
                  </button>
                </form>
              </>
            ) : (
              <div className={ContactCss.successState}>
                <div className={ContactCss.successIcon}>✓</div>

                <h2>Message sent successfully</h2>

                <p>
                  Thank you for contacting BusRoute. Our support team will get
                  back to you as soon as possible.
                </p>

                <button
                  type="button"
                  className={ContactCss.sendAnotherBtn}
                  onClick={handleSendAnother}
                >
                  Send Another Message
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={ContactCss.helpSection}>
        <div className={ContactCss.container}>
          <div className={ContactCss.helpHeader}>
            <span className={ContactCss.sectionTag}>QUICK HELP</span>

            <h2>Looking for something else?</h2>

            <p>You may find what you need without contacting support.</p>
          </div>

          <div className={ContactCss.helpCards}>
            <Link to="/routes" className={ContactCss.helpCard}>
              <span>🚌</span>

              <h3>Find a Route</h3>

              <p>Search available bus routes and destinations.</p>

              <strong>Explore Routes →</strong>
            </Link>

            <Link to="/schedule" className={ContactCss.helpCard}>
              <span>🕐</span>

              <h3>Bus Schedule</h3>

              <p>Check departure and arrival times.</p>

              <strong>View Schedule →</strong>
            </Link>

            <Link to="/booking" className={ContactCss.helpCard}>
              <span>🎫</span>

              <h3>My Booking</h3>

              <p>Check your ticket and booking information.</p>

              <strong>View Booking →</strong>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
