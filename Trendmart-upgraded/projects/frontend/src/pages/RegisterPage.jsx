import { Link } from "react-router-dom";
import LoginWomen from "../assets/imgs/login_women.svg";
import LoginMen from "../assets/imgs/login_men.svg";
import { RegistryForm } from "../components/RegistryForm";
import { GoogleAuthButton } from "../components/GoogleAuthButton";
import HomeLink from "../components/HomeLink";
import { GOOGLE_CLIENT_ID } from "../config";

import "../css/loginPage.css";

export default function RegisterPage() {
  return (
    <div className="lp-page">
      <div className="lp-shell lp-shell-register">
        <aside className="lp-brand">
          <Link to="/" className="lp-brand-logo" aria-label="TrendMart home">
            TRENDMART
          </Link>

          <div className="lp-images">
            <img src={LoginWomen} alt="" className="lp-img lp-img-women" />
            <img src={LoginMen} alt="" className="lp-img lp-img-men" />
          </div>

          <div className="lp-brand-text">
            <h2>Join the style.</h2>
            <p>Create an account to track orders and check out faster.</p>
          </div>
        </aside>

        <main className="lp-panel">
          <HomeLink />

          <Link to="/" className="lp-logo" aria-label="TrendMart home">
            TRENDMART
          </Link>

          <h1 className="lp-heading">Create account</h1>
          <p className="lp-sub">Sign up to start shopping</p>

          <RegistryForm />

          {GOOGLE_CLIENT_ID && (
            <>
              <div className="lp-separator">or</div>
              <GoogleAuthButton />
            </>
          )}

          <div className="lp-footer">
            Already have an account?
            <Link to="/login" className="lp-link">
              Log in
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
