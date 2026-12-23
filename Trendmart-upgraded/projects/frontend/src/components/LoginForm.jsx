import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Form, FloatingLabel } from "react-bootstrap";
import { useAuth } from "../hooks/useAuth";
import { useValidation } from "../hooks/useValidation";
import { apiErrorMessage } from "../utils/utils"; // CHANGED: same helper your forgot-password page uses

// Styles live in ../css/loginPage.css (imported by LoginPage)

export function LoginForm() {
  const [credential, setCredential] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);

  const { login, isLoading } = useAuth();

  // CHANGED: built-in popups (toasts) so messages always show on this page
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);
  const timers = useRef([]);

  const dismissToast = (id) =>
    setToasts((list) =>
      list.map((t) => (t.id === id ? { ...t, leaving: true } : t)),
    );

  const removeToast = (id) =>
    setToasts((list) => list.filter((t) => t.id !== id));

  const pushToast = (text, type = "error") => {
    const id = ++toastId.current;
    setToasts((list) => [
      ...list.slice(-3),
      { id, text, type, leaving: false },
    ]);
    timers.current.push(setTimeout(() => dismissToast(id), 4000));
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const showError = (msg) => pushToast(msg, "error");
  const showSuccess = (msg) => pushToast(msg, "success");
  const { validateUsername, validateEmail, validatePassword } = useValidation();

  // CHANGED: accepts one or more messages, shows each as its own popup
  const fail = (...messages) => {
    setToasts([]); // clear old messages so only the current problems show
    messages.forEach((msg) => showError(msg));
    setShake(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // CHANGED: check each field separately so each problem gets its own message
    const errors = [];
    const value = credential.trim();

    if (!value) {
      errors.push("Please enter your email or username");
    } else if (value.includes("@")) {
      if (!validateEmail(value)) errors.push("Invalid email address");
    } else if (!validateUsername(value)) {
      errors.push("Invalid username");
    }

    if (!password) {
      errors.push("Please enter your password");
    } else if (!validatePassword(password)) {
      errors.push("Invalid password");
    }

    if (errors.length) {
      fail(...errors);
      return;
    }

    try {
      await login({ credential: value, password });
      showSuccess("Login successful");
    } catch (error) {
      // CHANGED: shows the server's message (e.g. "Wrong password") instead of a generic one
      fail(apiErrorMessage(error, "Invalid email/username or password"));
    }
  };

  return (
    <Form
      className={`lp-form ${shake ? "lp-shake" : ""}`}
      onSubmit={handleSubmit}
      onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}
      noValidate // CHANGED: stops the browser blocking submit, so our popups always run
    >
      <div className="lp-field" style={{ "--i": 0 }}>
        <FloatingLabel controlId="loginCredential" label="Email or Username">
          <Form.Control
            type="text"
            value={credential}
            onChange={(e) => setCredential(e.target.value)}
            placeholder="Email or Username"
            autoComplete="username"
            maxLength={35}
          />
        </FloatingLabel>
      </div>

      <div className="lp-field lp-has-toggle" style={{ "--i": 1 }}>
        <FloatingLabel controlId="loginPassword" label="Password">
          <Form.Control
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            maxLength={20}
          />
        </FloatingLabel>
        <button
          type="button"
          className="lp-toggle"
          onClick={() => setShowPassword((s) => !s)}
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? "HIDE" : "SHOW"}
        </button>
      </div>

      <div className="lp-field lp-row" style={{ "--i": 2 }}>
        <Form.Check
          id="loginRemember"
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          label="Remember me"
        />
        <Link to="/forgot-password" className="lp-link">
          Forgot password?
        </Link>
      </div>

      {/* CHANGED: messages show here, just below "Forgot password?" */}
      {toasts.length > 0 && (
        <div className="lp-toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`lp-toast lp-toast-${t.type} ${t.leaving ? "lp-toast-leave" : ""}`}
              onAnimationEnd={(e) =>
                t.leaving &&
                e.animationName === "lp-toast-out" &&
                removeToast(t.id)
              }
            >
              <span className="lp-toast-icon" aria-hidden="true">
                {t.type === "success" ? "✓" : "!"}
              </span>
              <span className="lp-toast-text">{t.text}</span>
              <button
                type="button"
                className="lp-toast-close"
                onClick={() => dismissToast(t.id)}
                aria-label="Close message"
              >
                ×
              </button>
              <span className="lp-toast-bar" />
            </div>
          ))}
        </div>
      )}

      <div className="lp-field" style={{ "--i": 3 }}>
        <button type="submit" className="lp-button" disabled={isLoading}>
          {isLoading && <span className="lp-spinner" />}
          {isLoading ? "Logging in…" : "Login"}
        </button>
      </div>
    </Form>
  );
}
