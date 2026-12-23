import { Link } from "react-router-dom";
import LoginWomen from "../assets/imgs/login_women.svg";
import LoginMen from "../assets/imgs/login_men.svg";
import { LoginForm } from "../components/LoginForm";
import { GoogleAuthButton } from "../components/GoogleAuthButton";
import HomeLink from "../components/HomeLink";
import { GOOGLE_CLIENT_ID } from "../config";

import "../css/loginPage.css";

export default function LoginPage() {
  return (
    <div className="lp-page">
      <div className="lp-shell">
        <aside className="lp-brand">
          <Link to="/" className="lp-brand-logo" aria-label="TrendMart home">
            TRENDMART
          </Link>

          <div className="lp-images">
            <img src={LoginWomen} alt="" className="lp-img lp-img-women" />
            <img src={LoginMen} alt="" className="lp-img lp-img-men" />
          </div>

          <div className="lp-brand-text">
            <h2>Your style, delivered.</h2>
            <p>
              Log in to view your cart, track your orders and check out faster.
            </p>
          </div>
        </aside>

        <main className="lp-panel">
          <HomeLink />

          <Link to="/" className="lp-logo" aria-label="TrendMart home">
            TRENDMART
          </Link>

          <h1 className="lp-heading">Welcome back</h1>
          <p className="lp-sub">Log in to your account to continue</p>

          <LoginForm />

          {GOOGLE_CLIENT_ID && (
            <>
              <div className="lp-separator">or</div>
              <GoogleAuthButton />
            </>
          )}

          <div className="lp-footer">
            Don&apos;t have an account?
            <Link to="/register" className="lp-link">
              Sign up
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
