import { Link } from "react-router-dom";
import {
  InstagramIcon,
  FacebookIcon,
  TiktokIcon,
  PinterestIcon,
} from "../assets/Icons";
import esewaLogo from "../assets/icons/esewa.png";
import khaltiLogo from "../assets/icons/khalti.png";
import "../css/footer.css";

const SOCIAL_LINKS = [
  { href: "https://www.instagram.com/", label: "Instagram", Icon: InstagramIcon },
  { href: "https://www.facebook.com/", label: "Facebook", Icon: FacebookIcon },
  { href: "https://www.tiktok.com/", label: "TikTok", Icon: TiktokIcon },
  { href: "https://www.pinterest.com/", label: "Pinterest", Icon: PinterestIcon },
];

const PAYMENTS = [
  { name: "eSewa", logo: esewaLogo },
  { name: "Khalti", logo: khaltiLogo },
];

const LINK_GROUPS = [
  {
    title: "Shop",
    links: [
      { to: "/women/all", label: "Women" },
      { to: "/men/all", label: "Men" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about-us", label: "About us" },
      { to: "/contact-us", label: "Contact us" },
    ],
  },
  {
    title: "Support",
    links: [
      { to: "/faq", label: "FAQ" },
      { to: "/terms", label: "Terms and conditions" },
    ],
  },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Link to="/" className="footer-logo" aria-label="TRENDMART home">
              TRENDMART
            </Link>
            <p className="footer-tagline">Your style, delivered.</p>
            <a className="footer-email" href="mailto:support@trendmart.com">
              support@trendmart.com
            </a>
            <ul className="footer-social" aria-label="Social media">
              {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`TRENDMART on ${label}`}
                  >
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav className="footer-nav" aria-label="Footer">
            {LINK_GROUPS.map(({ title, links }) => (
              <div className="footer-group" key={title}>
                <h3>{title}</h3>
                <ul>
                  {links.map(({ to, label }) => (
                    <li key={to}>
                      <Link to={to}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">
            © {year} TRENDMART. All rights reserved.
          </p>

          <div className="footer-meta">
            <span>Nepal | English</span>
            <ul className="footer-payments" aria-label="Accepted payment methods">
              {PAYMENTS.map(({ name, logo }) => (
                <li key={name}>
                  <img src={logo} alt={name} width="40" height="24" loading="lazy" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}