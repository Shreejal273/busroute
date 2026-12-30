import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "./PaymentResult.module.css";

const API_URL = "http://localhost:5000";

export default function PaymentResult() {
  const location = useLocation();
  const navigate = useNavigate();

  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState(
    "Please wait while we verify your eSewa demo payment.",
  );
  const [bookingId, setBookingId] = useState(null);
  const [transactionUuid, setTransactionUuid] = useState("");
  const [paymentDetails, setPaymentDetails] = useState(null);

  useEffect(() => {
    let active = true;

    const verifyPayment = async () => {
      const params = new URLSearchParams(location.search);
      const uuid = params.get("transactionUuid");

      setTransactionUuid(uuid || "");

      if (!uuid) {
        setStatus("error");
        setMessage("The payment transaction ID is missing.");
        return;
      }

      const token = localStorage.getItem("token");

      if (!token) {
        setStatus("error");
        setMessage("Your login session is missing. Please log in again.");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/payments/mock/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            transactionUuid: uuid,
          }),
        });

        const result = await response.json();

        if (!active) return;

        if (!response.ok) {
          throw new Error(result.message || "Unable to verify payment.");
        }

        setBookingId(result.bookingId || null);

        setPaymentDetails({
          bookingId: result.bookingId,
          paymentId: result.paymentId,
          transactionUuid: uuid,
          paymentMethod: "esewa",
          paymentStatus: result.paymentStatus,
          bookingStatus: result.bookingStatus,
          totalFare: result.amount,
        });

        if (
          result.paymentStatus === "completed" &&
          result.bookingStatus === "confirmed" &&
          result.ticketAvailable === true
        ) {
          setStatus("success");
          setMessage(
            "Your eSewa demo payment was successful! Your bus booking has been confirmed.",
          );
          return;
        }

        if (result.paymentStatus === "review_required") {
          setStatus("review");
          setMessage(
            "Your booking requires additional review. Your ticket is not yet available.",
          );
          return;
        }

        if (
          result.paymentStatus === "expired" ||
          (result.paymentStatus === "pending" &&
            result.reservationActive === false)
        ) {
          setStatus("expired");
          setMessage(
            "Your payment reservation has expired. Please check your bookings.",
          );
          return;
        }

        if (result.paymentStatus === "failed") {
          setStatus("failed");
          setMessage(
            "Your eSewa demo payment was not completed. Your booking has not been confirmed.",
          );
          return;
        }

        if (result.paymentStatus === "cancelled") {
          setStatus("failed");
          setMessage(
            "You cancelled the payment. Your booking has not been confirmed.",
          );
          return;
        }

        if (result.paymentStatus === "pending") {
          setStatus("pending");
          setMessage(
            "Your payment is still pending. Please check your booking status.",
          );
          return;
        }

        setStatus("error");
        setMessage(
          "The payment result could not be confirmed. Please check your bookings.",
        );
      } catch (error) {
        console.error("eSewa demo payment verification error:", error);

        if (active) {
          setStatus("error");
          setMessage(
            error.message ||
              "An error occurred while verifying your eSewa demo payment.",
          );
        }
      }
    };

    verifyPayment();

    return () => {
      active = false;
    };
  }, [location.search]);

  const isChecking = status === "checking";

  const statusClass =
    status === "success"
      ? styles.success
      : status === "failed" || status === "expired" || status === "error"
        ? styles.error
        : status === "review"
          ? styles.review
          : styles.pending;

  const heading =
    status === "checking"
      ? "Verifying Payment"
      : status === "success"
        ? "Payment Successful"
        : status === "failed"
          ? "Payment Failed"
          : status === "expired"
            ? "Reservation Expired"
            : status === "review"
              ? "Payment Under Review"
              : status === "pending"
                ? "Payment Pending"
                : "Payment Verification";

  const statusIcon = isChecking
    ? "..."
    : status === "success"
      ? "✓"
      : status === "failed" || status === "expired"
        ? "!"
        : "i";

  const handleViewTicket = () => {
    if (paymentDetails?.bookingId) {
      navigate(`/booking-confirmation/${paymentDetails.bookingId}`, {
        state: paymentDetails,
      });
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={`${styles.statusIcon} ${statusClass}`}>
          {statusIcon}
        </div>

        <h1 className={styles.heading}>{heading}</h1>

        <p className={styles.message}>{message}</p>

        <p className={styles.transactionInfo}>
          <strong>Payment Method:</strong> eSewa Demo
        </p>

        {bookingId && (
          <p className={styles.bookingInfo}>
            <strong>Booking ID:</strong> {bookingId}
          </p>
        )}

        {transactionUuid && (
          <p className={styles.transactionInfo}>
            <strong>Transaction ID:</strong> {transactionUuid}
          </p>
        )}

        {status === "success" && (
          <p className={styles.waitMessage}>
            Your simulated payment has been verified and your ticket is ready.
          </p>
        )}

        {isChecking && (
          <p className={styles.waitMessage}>
            Please wait while your payment is being verified.
          </p>
        )}

        <div className={styles.actions}>
          {status === "success" && (
            <button
              type="button"
              className={styles.bookingsButton}
              onClick={handleViewTicket}
            >
              View Ticket
            </button>
          )}

          {!isChecking && (
            <button
              type="button"
              className={styles.homeButton}
              onClick={() => navigate("/bookings")}
            >
              View My Bookings
            </button>
          )}

          {!isChecking && status !== "success" && (
            <button
              type="button"
              className={styles.homeButton}
              onClick={() => navigate("/")}
            >
              Back to Home
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
