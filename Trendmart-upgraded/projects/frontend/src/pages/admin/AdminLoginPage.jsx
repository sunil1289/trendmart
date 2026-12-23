import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { adminService } from "../../services/adminService";
import { apiErrorMessage } from "../../utils/utils";
import shopLogo from "../../assets/icons/shop.svg";
import "../../css/admin.css";
import "../../css/adminLogin.css";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (adminService.hasToken()) return <Navigate to="/admin" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await adminService.login({ username: username.trim(), password });
      navigate(location.state?.from?.pathname || "/admin", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <header className="admin-login-brand">
          <h1>
            <img
              src={shopLogo}
              alt="TRENDMART"
              className="admin-login-logo"
              width="240"
              height="40"
            />
            <small>admin</small>
          </h1>
          <p>Sign in to manage your store</p>
        </header>
        <div className="admin-login-fields">
          {error && (
            <div className="alert alert-danger py-2" role="alert">
              {error}
            </div>
          )}
          <label className="form-label" htmlFor="admin-username">
            Username
          </label>
          <input
            id="admin-username"
            className="form-control mb-3"
            value={username}
            autoComplete="username"
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
          <label className="form-label" htmlFor="admin-password">
            Password
          </label>
          <input
            id="admin-password"
            className="form-control mb-4"
            type="password"
            value={password}
            autoComplete="current-password"
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn w-100" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </div>
      </form>
    </div>
  );
}
