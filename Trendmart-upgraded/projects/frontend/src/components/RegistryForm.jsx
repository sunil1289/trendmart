import { useState, useMemo } from "react";
import { Form, FloatingLabel } from "react-bootstrap";
import { useAuth } from "../hooks/useAuth";
import { useFeedback } from "../hooks/useFeedback";
import { useValidation } from "../hooks/useValidation";

import "../css/authForms.css";

const STRENGTH = [
  { label: "Too weak", color: "#e5484d" },
  { label: "Weak", color: "#f76b15" },
  { label: "Okay", color: "#ffb224" },
  { label: "Good", color: "#46a758" },
  { label: "Strong", color: "#30a46c" },
];

function getStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length >= 12) score++;
  return Math.min(score, 4);
}

export function RegistryForm() {
  const [email, setEmail] = useState("");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptPolitics, setAcceptPolitics] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);

  const { register, isLoading } = useAuth();
  const { showError, showSuccess } = useFeedback();
  const { validateUsername, validateEmail, validatePassword, passwordsMatch } =
    useValidation();

  const strength = useMemo(() => getStrength(password), [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = [];

    if (!validateUsername(user))
      errors.push("Username can only contain letters, numbers and underscores");
    if (!validateEmail(email)) errors.push("Invalid email format");
    if (!validatePassword(password)) errors.push("Invalid password");
    if (!passwordsMatch(password, confirmPassword))
      errors.push("Passwords don't match");
    if (!acceptPolitics)
      errors.push("You must accept the terms and conditions");

    if (errors.length) {
      errors.forEach(showError);
      setShake(true);
      return;
    }

    try {
      await register({ username: user, email, password });
      showSuccess("Register successful");
    } catch (err) {
      showError(err.errors?.[0]?.message || err.message);
      setShake(true);
    }
  };

  return (
    <Form
      className={`auth-form ${shake ? "shake" : ""}`}
      onSubmit={handleSubmit}
      onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}
    >
      <div className="auth-field" style={{ "--i": 0 }}>
        <FloatingLabel controlId="regUsername" label="Username">
          <Form.Control
            type="text"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            placeholder="Username"
            autoComplete="username"
            minLength={4}
            maxLength={20}
            required
          />
        </FloatingLabel>
      </div>

      <div className="auth-field" style={{ "--i": 1 }}>
        <FloatingLabel controlId="regEmail" label="Email">
          <Form.Control
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            autoComplete="email"
            maxLength={35}
            required
          />
        </FloatingLabel>
      </div>

      <div className="auth-field has-toggle" style={{ "--i": 2 }}>
        <FloatingLabel controlId="regPassword" label="Password">
          <Form.Control
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="new-password"
            minLength={8}
            maxLength={20}
            required
          />
        </FloatingLabel>
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShowPassword((s) => !s)}
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? "HIDE" : "SHOW"}
        </button>

        {password && (
          <>
            <div className="strength-bar">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  style={{
                    backgroundColor:
                      i < Math.max(strength, 1)
                        ? STRENGTH[strength].color
                        : undefined,
                  }}
                />
              ))}
            </div>
            <div
              className="strength-label"
              style={{ color: STRENGTH[strength].color }}
            >
              {STRENGTH[strength].label}
            </div>
          </>
        )}
      </div>

      <div className="auth-field" style={{ "--i": 3 }}>
        <FloatingLabel controlId="regConfirmPassword" label="Confirm Password">
          <Form.Control
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm Password"
            autoComplete="new-password"
            minLength={8}
            maxLength={20}
            required
          />
        </FloatingLabel>
        {confirmPassword && (
          <div
            key={password === confirmPassword ? "ok" : "bad"}
            className={`match-hint ${password === confirmPassword ? "ok" : "bad"}`}
          >
            {password === confirmPassword
              ? "✓ Passwords match"
              : "✗ Passwords don't match"}
          </div>
        )}
      </div>

      <div className="auth-field" style={{ "--i": 4 }}>
        <Form.Check
          id="regAcceptTerms"
          className="auth-check"
          type="checkbox"
          checked={acceptPolitics}
          onChange={(e) => setAcceptPolitics(e.target.checked)}
          label="I accept the terms and conditions"
          required
        />
      </div>

      <div className="auth-field" style={{ "--i": 5 }}>
        <button type="submit" className="auth-button" disabled={isLoading}>
          {isLoading && <span className="auth-spinner" />}
          {isLoading ? "Creating account…" : "Register"}
        </button>
      </div>
    </Form>
  );
}
