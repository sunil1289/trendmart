import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, FloatingLabel } from "react-bootstrap";
import LoginWomen from "../assets/imgs/login_women.svg";
import LoginMen from "../assets/imgs/login_men.svg";
import { useFeedback } from "../hooks/useFeedback";
import { useValidation } from "../hooks/useValidation";
import { useCountdown, formatClock } from "../hooks/useCountdown";
import { passwordResetService } from "../services/passwordResetService";
import { apiErrorMessage } from "../utils/utils";

import "../css/loginPage.css";
import "../css/forgotPassword.css";

const maskEmail = (email) => {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 2)}${"*".repeat(Math.max(1, name.length - 2))}@${domain}`;
};

const STEPS = ["email", "otp", "password"];

/**
 * Steps:  email  ->  otp  ->  password  ->  done
 * All the real work (OTP, expiry, attempts, resend limits, password update) happens on the server.
 */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showError, showSuccess } = useFeedback();
  const { validateEmail, validatePassword, passwordsMatch } = useValidation();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState(null);
  const [otpExpiresAt, setOtpExpiresAt] = useState(null); // absolute time (ms), from the server's "expiresInSeconds"
  const [resendAt, setResendAt] = useState(null);
  const [tokenExpiresAt, setTokenExpiresAt] = useState(null);
  const [shake, setShake] = useState(false);
  const otpInput = useRef(null);

  const otpLeft = useCountdown(otpExpiresAt);
  const resendLeft = useCountdown(resendAt);
  const tokenLeft = useCountdown(tokenExpiresAt);
  const otpExpired = step === "otp" && otpExpiresAt !== null && otpLeft === 0;

  // Show the error toast and shake the form
  const fail = (msg) => {
    showError(msg);
    setShake(true);
  };

  useEffect(() => {
    if (step === "otp") otpInput.current?.focus();
  }, [step]);

  // The reset session (after a correct OTP) also expires on the server: send the user back when it does.
  useEffect(() => {
    if (step === "password" && tokenExpiresAt && tokenLeft === 0) {
      setStep("email");
      setMessage("Your reset session expired. Please request a new code.");
    }
  }, [step, tokenExpiresAt, tokenLeft]);

  const startTimers = (data) => {
    const now = Date.now();
    setOtpExpiresAt(now + data.expiresInSeconds * 1000);
    setResendAt(now + data.resendInSeconds * 1000);
  };

  const handleSendEmail = async (event) => {
    event.preventDefault();
    setMessage("");
    const value = email.trim().toLowerCase();
    if (!validateEmail(value)) {
      fail("Enter a valid email address");
      return;
    }
    setBusy(true);
    try {
      const data = await passwordResetService.requestOtp(value);
      setEmail(value);
      startTimers(data);
      setOtp("");
      setAttemptsLeft(null);
      setStep("otp");
      showSuccess(data.message);
    } catch (error) {
      const wait = error.response?.data?.retryAfterSeconds;
      if (wait) {
        // A code was just sent: continue to the code screen with the remaining cooldown
        setEmail(value);
        setResendAt(Date.now() + wait * 1000);
        setStep("otp");
      }
      fail(apiErrorMessage(error, "Could not send the code"));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    if (otpExpired) {
      fail("This code has expired. Request a new one.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      fail("Enter the 6-digit code");
      return;
    }
    setBusy(true);
    try {
      const data = await passwordResetService.verifyOtp({ email, otp });
      setResetToken(data.resetToken);
      setTokenExpiresAt(Date.now() + data.expiresInSeconds * 1000);
      setOtpExpiresAt(null);
      setStep("password");
      showSuccess("Code verified");
    } catch (error) {
      const data = error.response?.data;
      setOtp("");
      if (data?.attemptsLeft !== undefined) setAttemptsLeft(data.attemptsLeft);
      if (data?.code === "OTP_EXPIRED") setOtpExpiresAt(Date.now());
      if (data?.code === "OTP_LOCKED" || data?.code === "NO_ACTIVE_OTP")
        setOtpExpiresAt(Date.now());
      fail(apiErrorMessage(error, "Could not verify the code"));
      otpInput.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    try {
      const data = await passwordResetService.resendOtp(email);
      startTimers(data); // a new code and a fresh expiry time
      setOtp("");
      setAttemptsLeft(null);
      showSuccess("A new code has been sent");
      otpInput.current?.focus();
    } catch (error) {
      const wait = error.response?.data?.retryAfterSeconds;
      if (wait) setResendAt(Date.now() + wait * 1000);
      fail(apiErrorMessage(error, "Could not resend the code"));
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (!validatePassword(newPassword)) {
      fail(
        "Password must be 8-20 characters with at least one uppercase letter and one number",
      );
      return;
    }
    if (!passwordsMatch(newPassword, confirmPassword)) {
      fail("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const data = await passwordResetService.resetPassword({
        email,
        resetToken,
        newPassword,
      });
      setMessage(data.message);
      setNewPassword("");
      setConfirmPassword("");
      setResetToken("");
      setStep("done");
      showSuccess("Password changed");
    } catch (error) {
      if (error.response?.data?.code === "RESET_SESSION_INVALID") {
        setStep("email");
        setMessage("Your reset session expired. Please request a new code.");
      }
      fail(apiErrorMessage(error, "Could not change the password"));
    } finally {
      setBusy(false);
    }
  };

  const rules = [
    {
      ok: newPassword.length >= 8 && newPassword.length <= 20,
      text: "8-20 characters",
    },
    { ok: /[A-Z]/.test(newPassword), text: "One uppercase letter" },
    { ok: /[0-9]/.test(newPassword), text: "One number" },
    {
      ok: newPassword.length > 0 && newPassword === confirmPassword,
      text: "Both passwords match",
    },
  ];

  const stepIndex = step === "done" ? STEPS.length : STEPS.indexOf(step);
  const formProps = {
    className: `lp-form fp-step ${shake ? "lp-shake" : ""}`,
    noValidate: true,
    onAnimationEnd: (e) => e.target === e.currentTarget && setShake(false),
  };

  return (
    <div className="lp-page">
      <div className="lp-shell">
        {/* Left panel with your illustrations — hidden on phones via CSS */}
        <aside className="lp-brand">
          <Link to="/" className="lp-brand-logo">
            TRENDMART
          </Link>

          <div className="lp-images">
            <img src={LoginWomen} alt="Women" className="lp-img lp-img-women" />
            <img src={LoginMen} alt="Men" className="lp-img lp-img-men" />
          </div>

          <div className="lp-brand-text">
            <h2>Locked out?</h2>
            <p>No worries. Reset your password in three quick steps.</p>
          </div>
        </aside>

        <main className="lp-panel">
          <Link to="/" className="lp-logo">
            TRENDMART
          </Link>

          {/* Progress: email → code → new password */}
          <div
            className="fp-progress"
            aria-label={`Step ${Math.min(stepIndex + 1, 3)} of 3`}
          >
            {STEPS.map((s, i) => (
              <span
                key={s}
                className={`fp-progress-dot ${i < stepIndex ? "done" : ""} ${i === stepIndex ? "active" : ""}`}
              />
            ))}
          </div>

          {step === "email" && (
            <Form key="email" onSubmit={handleSendEmail} {...formProps}>
              <div>
                <h1 className="lp-heading">Forgot password?</h1>
                <p className="lp-sub fp-sub">
                  Enter the email address of your account and we will send you a
                  6-digit verification code.
                </p>
              </div>
              {message && <p className="fp-notice">{message}</p>}
              <div className="lp-field" style={{ "--i": 0 }}>
                <FloatingLabel controlId="fpEmail" label="Email address">
                  <Form.Control
                    type="email"
                    value={email}
                    placeholder="Email address"
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={255}
                    autoComplete="email"
                    required
                    autoFocus
                  />
                </FloatingLabel>
              </div>
              <div className="lp-field" style={{ "--i": 1 }}>
                <button type="submit" className="lp-button" disabled={busy}>
                  {busy && <span className="lp-spinner" />}
                  {busy ? "Sending code…" : "Send code"}
                </button>
              </div>
            </Form>
          )}

          {step === "otp" && (
            <Form key="otp" onSubmit={handleVerify} {...formProps}>
              <div>
                <h1 className="lp-heading">Enter the code</h1>
                <p className="lp-sub fp-sub">
                  We sent a 6-digit code to <strong>{maskEmail(email)}</strong>.
                </p>
              </div>

              <div className="lp-field" style={{ "--i": 0 }}>
                <Form.Control
                  ref={otpInput}
                  className="fp-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  disabled={otpExpired}
                  aria-label="6-digit code"
                />
              </div>

              <p
                className={`fp-timer ${otpExpired ? "expired" : otpLeft <= 30 ? "warning" : ""}`}
                role="timer"
                aria-live="off"
              >
                {otpExpired ? (
                  "This code has expired."
                ) : otpExpiresAt === null ? (
                  "Use the most recent code we emailed you."
                ) : (
                  <>
                    Code expires in <strong>{formatClock(otpLeft)}</strong>
                  </>
                )}
              </p>
              {attemptsLeft !== null && !otpExpired && (
                <p className="fp-notice">
                  Incorrect code. {attemptsLeft} attempt
                  {attemptsLeft === 1 ? "" : "s"} left.
                </p>
              )}

              <div className="lp-field" style={{ "--i": 1 }}>
                <button
                  type="submit"
                  className="lp-button"
                  disabled={busy || otpExpired || otp.length !== 6}
                >
                  {busy && <span className="lp-spinner" />}
                  {busy ? "Verifying…" : "Verify code"}
                </button>
              </div>

              <div className="fp-links">
                <button
                  type="button"
                  className="fp-link-button"
                  onClick={handleResend}
                  disabled={busy || resendLeft > 0}
                >
                  {resendLeft > 0
                    ? `Resend code in ${resendLeft}s`
                    : "Resend code"}
                </button>
                <button
                  type="button"
                  className="fp-link-button"
                  onClick={() => {
                    setStep("email");
                    setMessage("");
                  }}
                >
                  Use a different email
                </button>
              </div>
            </Form>
          )}

          {step === "password" && (
            <Form key="password" onSubmit={handleChangePassword} {...formProps}>
              <div>
                <h1 className="lp-heading">Choose a new password</h1>
                <p className="lp-sub fp-sub">
                  Code verified. Finish within{" "}
                  <strong
                    className={tokenLeft <= 60 ? "fp-time-warning" : undefined}
                  >
                    {formatClock(tokenLeft)}
                  </strong>
                  .
                </p>
              </div>

              <div className="lp-field lp-has-toggle" style={{ "--i": 0 }}>
                <FloatingLabel controlId="fpNewPassword" label="New password">
                  <Form.Control
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    placeholder="New password"
                    onChange={(e) => setNewPassword(e.target.value)}
                    maxLength={20}
                    autoComplete="new-password"
                    required
                    autoFocus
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

              <div className="lp-field" style={{ "--i": 1 }}>
                <FloatingLabel
                  controlId="fpConfirmPassword"
                  label="Confirm new password"
                >
                  <Form.Control
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    placeholder="Confirm new password"
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    maxLength={20}
                    autoComplete="new-password"
                    required
                  />
                </FloatingLabel>
              </div>

              <ul className="fp-rules">
                {rules.map((rule) => (
                  <li key={rule.text} className={rule.ok ? "ok" : ""}>
                    <span className="fp-rule-icon">{rule.ok ? "✓" : ""}</span>
                    {rule.text}
                  </li>
                ))}
              </ul>

              <div className="lp-field" style={{ "--i": 2 }}>
                <button type="submit" className="lp-button" disabled={busy}>
                  {busy && <span className="lp-spinner" />}
                  {busy ? "Saving…" : "Change password"}
                </button>
              </div>
            </Form>
          )}

          {step === "done" && (
            <div key="done" className="lp-form fp-step fp-done">
              <div className="fp-success-icon" aria-hidden="true">
                <svg viewBox="0 0 52 52">
                  <circle cx="26" cy="26" r="24" />
                  <path d="M15 27l7 7 15-15" />
                </svg>
              </div>
              <h1 className="lp-heading">Password changed</h1>
              <p className="lp-sub fp-sub">{message}</p>
              <button
                type="button"
                className="lp-button"
                onClick={() => navigate("/login", { replace: true })}
              >
                Back to login
              </button>
            </div>
          )}

          <div className="lp-footer">
            Remembered it?
            <Link to="/login" className="lp-link">
              Log in
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
