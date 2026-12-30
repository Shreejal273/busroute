import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaLock, FaShieldAlt, FaUser } from "react-icons/fa";
import styles from "./MockPayment.module.css";

const API_URL = "http://localhost:5000";

export default function MockPayment() {
  const location = useLocation();
  const navigate = useNavigate();

  const { bookingId, transactionUuid, paymentId, amount, expiresAt } =
    location.state || {};

  const [step, setStep] = useState("login");
  const [accountId, setAccountId] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const formattedAmount = Number(amount || 0).toLocaleString("en-NP", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const handleContinue = (event) => {
    event.preventDefault();

    if (!accountId.trim() || !accessCode.trim()) {
      setError("Please enter your demo account ID and access code.");
      return;
    }

    setError("");
    setStep("verification");
  };

  const handlePayment = async (outcome) => {
    if (!transactionUuid) {
      setError("Payment information is missing. Please return and try again.");
      return;
    }

    if (outcome === "success" && !/^\d{6}$/.test(verificationCode)) {
      setError("Please enter a six-digit verification code.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/payments/mock/process`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          transactionUuid,
          outcome,
        }),
      });

      const data = await response.json();

      if (
        !response.ok &&
        data.paymentStatus !== "review_required" &&
        data.paymentStatus !== "expired"
      ) {
        throw new Error(
          data.message || "Unable to process eSewa demo payment.",
        );
      }

      navigate(
        `/payment-result?transactionUuid=${encodeURIComponent(transactionUuid)}`,
        {
          state: {
            bookingId,
            paymentId,
            transactionUuid,
            amount,
            paymentMethod: "esewa",
          },
        },
      );
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!bookingId || !transactionUuid) {
    return (
      <div className={styles.page}>
        <div className={styles.errorCard}>
          <h2>Payment session not found</h2>
          <p>Please return to the booking process and try again.</p>
          <button
            onClick={() => navigate("/")}
            className={styles.primaryButton}
          >
            Go to Homepage
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <FaArrowLeft />
        </button>

        <div className={styles.logo}>
          <span className={styles.logoMark}>e</span>
          <span>Sewa</span>
        </div>

        <span className={styles.language}>English</span>
      </header>

      <main className={styles.checkout}>
        <section className={styles.paymentSummary}>
          <div className={styles.merchant}>
            <div className={styles.merchantIcon}>e</div>
            <div>
              <h3>eSewa Payment</h3>
              <p>Bus Ticket Booking</p>
            </div>
          </div>

          <div className={styles.totalSection}>
            <span>Total Amount</span>
            <h1>
              <span>NPR.</span> {formattedAmount}
            </h1>
          </div>

          <div className={styles.amountDetails}>
            <div>
              <span>Booking ID</span>
              <strong>{bookingId}</strong>
            </div>

            <div>
              <span>Product Amount</span>
              <strong>{formattedAmount}</strong>
            </div>

            <div>
              <span>Total Amount</span>
              <strong>{formattedAmount}</strong>
            </div>
          </div>

          <div className={styles.promoBanner}>
            <span className={styles.promoSmall}>eSewa Demo</span>
            <strong>Your Journey Starts Here</strong>
            <span>Complete your bus ticket booking.</span>
            <div className={styles.promoDecoration}>BUS</div>
          </div>

          <div className={styles.secureNote}>
            <FaShieldAlt />
            <span>Simulated payment for demonstration</span>
          </div>
        </section>

        <section className={styles.paymentPanel}>
          {step === "login" ? (
            <div className={styles.formCard}>
              <h2>Demo Payment Login</h2>

              <form onSubmit={handleContinue}>
                <label className={styles.inputWrap}>
                  <FaUser />
                  <input
                    type="text"
                    placeholder="Account ID"
                    value={accountId}
                    onChange={(event) => setAccountId(event.target.value)}
                    autoComplete="off"
                  />
                </label>

                <label className={styles.inputWrap}>
                  <FaLock />
                  <input
                    type="password"
                    placeholder="Access Code"
                    value={accessCode}
                    onChange={(event) => setAccessCode(event.target.value)}
                    autoComplete="off"
                  />
                </label>

                {error && <p className={styles.errorMessage}>{error}</p>}

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={loading}
                >
                  CONTINUE
                </button>
              </form>
            </div>
          ) : (
            <div className={styles.formCard}>
              <div className={styles.verificationIllustration}>
                <div className={styles.phoneIllustration}>
                  <div className={styles.phoneTop}></div>
                  <div className={styles.phoneLine}></div>
                  <div className={styles.phoneLineShort}></div>
                  <div className={styles.codeBubble}>******</div>
                </div>
              </div>

              <h2>Enter a verification code</h2>

              <p className={styles.panelSubtitle}>
                Enter any six-digit code to simulate payment verification.
              </p>

              {expiresAt && (
                <p className={styles.expiryText}>
                  Your payment reservation is valid for a limited time.
                </p>
              )}

              <label className={styles.inputWrap}>
                <span className={styles.hashIcon}>#</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter verification code"
                  value={verificationCode}
                  onChange={(event) =>
                    setVerificationCode(
                      event.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                />
              </label>

              <p className={styles.demoHint}>
                Simulated verification only. No SMS, real OTP, or eSewa
                transaction is performed.
              </p>

              {error && <p className={styles.errorMessage}>{error}</p>}

              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => handlePayment("success")}
                disabled={loading}
              >
                {loading ? "PROCESSING..." : "VERIFY PAYMENT"}
              </button>

              <button
                type="button"
                className={styles.backToLogin}
                onClick={() => {
                  setError("");
                  setStep("login");
                }}
                disabled={loading}
              >
                Back to Login
              </button>
            </div>
          )}

          <div className={styles.cancelSection}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={() => handlePayment("cancelled")}
              disabled={loading}
            >
              CANCEL PAYMENT
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
