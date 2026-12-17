import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";

import Logincss from "./Login.module.css";
import LogoImage from "../../assets/images/Logo.png";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const bookingState = location.state?.bookingState;
  const bookingDestination = location.state?.from;

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.message ||
            "Login failed. Please check your username and password.",
        );
        return;
      }

      if (!data.token || !data.user) {
        setError("Login response is missing user or authentication data.");
        return;
      }

      login(data.user, data.token);

      if (data.user.role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }

      if (data.user.role === "driver") {
        navigate("/driver", { replace: true });
        return;
      }

      if (bookingState && bookingDestination) {
        navigate(bookingDestination, {
          state: bookingState,
          replace: true,
        });
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error("Login error:", error);

      setError(
        "Unable to connect to the server. Please make sure the backend is running.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={Logincss.page}>
      <div className={Logincss.card}>
        <img src={LogoImage} alt="BusRoute" className={Logincss.logo} />

        <h1>Welcome back</h1>

        <p className={Logincss.subtitle}>
          {bookingState
            ? "Login to continue with your bus booking."
            : "Login to continue your journey with BusRoute."}
        </p>

        {error && <div className={Logincss.error}>{error}</div>}

        <form onSubmit={handleLogin}>
          <div className={Logincss.inputGroup}>
            <label htmlFor="username">Username</label>

            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError("");
              }}
              autoComplete="username"
            />
          </div>

          <div className={Logincss.inputGroup}>
            <label htmlFor="password">Password</label>

            <div className={Logincss.passwordWrapper}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                autoComplete="current-password"
              />

              <button
                type="button"
                className={Logincss.eyeButton}
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          <div className={Logincss.options}>
            <label className={Logincss.remember}>
              <input type="checkbox" />
              <span>Remember me</span>
            </label>

            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          <button
            type="submit"
            className={Logincss.loginButton}
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className={Logincss.registerText}>
          Don't have an account?{" "}
          <Link
            to="/register"
            state={{
              from: bookingDestination,
              bookingState,
            }}
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
