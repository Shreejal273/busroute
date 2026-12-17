import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";

import Registercss from "./Register.module.css";
import LogoImage from "../../assets/images/Logo.png";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const bookingState = location.state?.bookingState;
  const bookingDestination = location.state?.from;

  const validateForm = () => {
    const newErrors = {};

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();
    const trimmedMobile = mobile.trim();

    if (!trimmedFirstName) {
      newErrors.firstName = "First name is required.";
    } else if (!/^[a-zA-Z\s]+$/.test(trimmedFirstName)) {
      newErrors.firstName = "First name can only contain letters and spaces.";
    }

    if (!trimmedLastName) {
      newErrors.lastName = "Last name is required.";
    } else if (!/^[a-zA-Z\s]+$/.test(trimmedLastName)) {
      newErrors.lastName = "Last name can only contain letters and spaces.";
    }

    if (!trimmedEmail) {
      newErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!trimmedUsername) {
      newErrors.username = "Username is required.";
    } else if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
      newErrors.username =
        "Username can only contain letters, numbers and underscore.";
    } else if (trimmedUsername.length < 3) {
      newErrors.username = "Username must be at least 3 characters.";
    }

    if (!trimmedMobile) {
      newErrors.mobile = "Mobile number is required.";
    } else if (!/^(98|97|96)[0-9]{8}$/.test(trimmedMobile)) {
      newErrors.mobile =
        "Enter a valid 10-digit Nepal mobile number starting with 96, 97 or 98.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    } else {
      const passwordRequirements = [];

      if (password.length < 8) {
        passwordRequirements.push("at least 8 characters");
      }

      if (!/[A-Z]/.test(password)) {
        passwordRequirements.push("one uppercase letter");
      }

      if (!/[a-z]/.test(password)) {
        passwordRequirements.push("one lowercase letter");
      }

      if (!/[0-9]/.test(password)) {
        passwordRequirements.push("one number");
      }

      if (!/[@$!%*?&#]/.test(password)) {
        passwordRequirements.push("one special character");
      }

      if (passwordRequirements.length > 0) {
        newErrors.password =
          "Password must contain " + passwordRequirements.join(", ") + ".";
      }
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    return newErrors;
  };

  const clearFieldError = (field) => {
    setErrors((previousErrors) => {
      const updatedErrors = { ...previousErrors };

      delete updatedErrors[field];
      delete updatedErrors.general;

      return updatedErrors;
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);

      const firstErrorField = Object.keys(validationErrors)[0];

      setTimeout(() => {
        document.getElementById(firstErrorField)?.focus();
      }, 0);

      return;
    }

    try {
      setLoading(true);
      setErrors({});

      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim().toLowerCase(),
          username: username.trim(),
          mobile: mobile.trim(),
          password,
        }),
      });

      const responseText = await response.text();

      let data = {};

      try {
        data = JSON.parse(responseText);
      } catch {
        data = {
          message: responseText || "Registration failed.",
        };
      }

      if (!response.ok) {
        setErrors({
          general: data.message || "Registration failed.",
        });

        return;
      }

      if (bookingState && bookingDestination) {
        navigate("/login", {
          state: {
            from: bookingDestination,
            bookingState,
            registeredUsername: username.trim(),
          },
          replace: true,
        });

        return;
      }

      navigate("/login");
    } catch (error) {
      console.error("Registration error:", error);

      setErrors({
        general:
          "Cannot connect to the server. Please make sure the backend is running.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={Registercss.page}>
      <div className={Registercss.card}>
        <img src={LogoImage} alt="BusRoute" className={Registercss.logo} />

        <h1>Create an account</h1>

        <p className={Registercss.subtitle}>
          {bookingState
            ? "Create an account to continue with your bus booking."
            : "Register with BusRoute and make your journey easier."}
        </p>

        {errors.general && (
          <div className={Registercss.generalError} role="alert">
            {errors.general}
          </div>
        )}

        <form onSubmit={handleRegister} noValidate>
          <div className={Registercss.inputGroup}>
            <label htmlFor="firstName">First Name</label>

            <input
              id="firstName"
              type="text"
              placeholder="Enter your first name"
              value={firstName}
              className={errors.firstName ? Registercss.inputError : ""}
              onChange={(e) => {
                setFirstName(e.target.value);
                clearFieldError("firstName");
              }}
              autoComplete="given-name"
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={
                errors.firstName ? "firstName-error" : undefined
              }
            />

            {errors.firstName && (
              <div id="firstName-error" className={Registercss.fieldError}>
                {errors.firstName}
              </div>
            )}
          </div>

          <div className={Registercss.inputGroup}>
            <label htmlFor="lastName">Last Name</label>

            <input
              id="lastName"
              type="text"
              placeholder="Enter your last name"
              value={lastName}
              className={errors.lastName ? Registercss.inputError : ""}
              onChange={(e) => {
                setLastName(e.target.value);
                clearFieldError("lastName");
              }}
              autoComplete="family-name"
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={errors.lastName ? "lastName-error" : undefined}
            />

            {errors.lastName && (
              <div id="lastName-error" className={Registercss.fieldError}>
                {errors.lastName}
              </div>
            )}
          </div>

          <div className={Registercss.inputGroup}>
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              className={errors.email ? Registercss.inputError : ""}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
            />

            {errors.email && (
              <div id="email-error" className={Registercss.fieldError}>
                {errors.email}
              </div>
            )}
          </div>

          <div className={Registercss.inputGroup}>
            <label htmlFor="username">Username</label>

            <input
              id="username"
              type="text"
              placeholder="Choose a username"
              value={username}
              className={errors.username ? Registercss.inputError : ""}
              onChange={(e) => {
                setUsername(e.target.value);
                clearFieldError("username");
              }}
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? "username-error" : undefined}
            />

            {errors.username && (
              <div id="username-error" className={Registercss.fieldError}>
                {errors.username}
              </div>
            )}
          </div>

          <div className={Registercss.inputGroup}>
            <label htmlFor="mobile">Mobile Number</label>

            <input
              id="mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Enter 10-digit mobile number"
              value={mobile}
              className={errors.mobile ? Registercss.inputError : ""}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "");

                if (value.length <= 10) {
                  setMobile(value);
                  clearFieldError("mobile");
                }
              }}
              autoComplete="tel"
              aria-invalid={Boolean(errors.mobile)}
              aria-describedby={errors.mobile ? "mobile-error" : undefined}
            />

            {errors.mobile && (
              <div id="mobile-error" className={Registercss.fieldError}>
                {errors.mobile}
              </div>
            )}
          </div>

          <div className={Registercss.inputGroup}>
            <label htmlFor="password">Password</label>

            <div className={Registercss.passwordWrapper}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a strong password"
                value={password}
                className={errors.password ? Registercss.inputError : ""}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
              />

              <button
                type="button"
                className={Registercss.eyeButton}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {errors.password && (
              <div id="password-error" className={Registercss.fieldError}>
                {errors.password}
              </div>
            )}
          </div>

          <div className={Registercss.inputGroup}>
            <label htmlFor="confirmPassword">Confirm Password</label>

            <div className={Registercss.passwordWrapper}>
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm your password"
                value={confirmPassword}
                className={errors.confirmPassword ? Registercss.inputError : ""}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFieldError("confirmPassword");
                }}
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword ? "confirmPassword-error" : undefined
                }
              />

              <button
                type="button"
                className={Registercss.eyeButton}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {errors.confirmPassword && (
              <div
                id="confirmPassword-error"
                className={Registercss.fieldError}
              >
                {errors.confirmPassword}
              </div>
            )}
          </div>

          <button
            type="submit"
            className={Registercss.registerButton}
            disabled={loading}
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>

        <div className={Registercss.divider}>
          <span>or</span>
        </div>

        <p className={Registercss.loginText}>
          Already have an account?{" "}
          <Link
            to="/login"
            state={{
              from: bookingDestination,
              bookingState,
            }}
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
