import { Link, NavLink } from "react-router-dom";
import NoFoundPage from "./NoFoundPage";
import "../css/storefront.css";
import "../css/infoPage.css";

// Check these paths against routes.jsx and change them if they are different
const MENU = [
  { to: "/about-us", label: "About us" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact-us", label: "Contact us" },
  { to: "/terms", label: "Terms and conditions" },
];

const PAGES = {
  "about-us": {
    crumb: "About us",
    title: "About TrendMart",
    intro:
      "TrendMart is an online clothing store for men and women, with delivery across Nepal.",
    sections: [
      {
        heading: "Why we built it",
        paragraphs: [
          "Buying clothes should be simple. TrendMart keeps every product, size and price in one place, so you can shop from home without messaging a seller for every detail.",
        ],
      },
    ],
    points: [
      {
        title: "Men and women",
        text: "Browse collections by category and find what suits you.",
      },
      {
        title: "Secure payment",
        text: "Pay with eSewa or Khalti. All prices are in NPR.",
      },
      {
        title: "Order tracking",
        text: "Follow your order from checkout to delivery in your account.",
      },
    ],
  },

  faq: {
    crumb: "FAQ",
    title: "Frequently asked questions",
    intro: "Quick answers about payment, orders and cancellations.",
    faqs: [
      {
        q: "How can I pay?",
        a: "We accept eSewa and Khalti. All prices are in Nepalese Rupees (NPR).",
      },
      {
        q: "When is my order confirmed?",
        a: 'As soon as your payment is verified by the payment provider. Until then it appears as "Pending" in your order history.',
      },
      {
        q: "My payment failed or I cancelled it. What now?",
        a: 'Open the order in your profile and choose "Pay now" to try again, or cancel the order.',
      },
      {
        q: "Can I cancel an order?",
        a: "Unpaid orders can be cancelled from your order page. For paid orders please contact us.",
      },
    ],
  },

  "contact-us": {
    crumb: "Contact us",
    title: "Contact us",
    intro: "Questions about an order or a product? Send us an email.",
    contact: {
      email: "support@trendmart.com",
      checklist: [
        "Your order number, for example TRC-000123",
        "The name and email used on your account",
        "A short description of the problem",
      ],
    },
  },

  terms: {
    crumb: "Terms and conditions",
    title: "Terms and conditions",
    intro: "Please read these terms before you place an order.",
    numbered: [
      {
        heading: "Prices",
        text: "Prices are shown in Nepalese Rupees (NPR) and may change without notice. The price you pay is the price shown at checkout.",
      },
      {
        heading: "Orders and payment",
        text: "Orders are processed only after payment has been confirmed by eSewa or Khalti. Unpaid orders are cancelled automatically and the items are released back to stock.",
      },
      {
        heading: "Delivery",
        text: "Delivery times depend on your location and are confirmed by our team once your order is processed.",
      },
    ],
  },
};

export default function InfoPage({ page }) {
  const content = PAGES[page];
  if (!content) return <NoFoundPage />;

  return (
    <main className="ip">
      <nav className="ip-crumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{content.crumb}</span>
      </nav>

      <div className="ip-layout">
        <aside className="ip-side" aria-label="Help and information">
          <p className="ip-side-title">Help and information</p>
          <ul>
            {MENU.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `ip-side-link ${isActive ? "active" : ""}`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </aside>

        <article className="ip-content">
          <h1>{content.title}</h1>
          {content.intro && <p className="ip-intro">{content.intro}</p>}

          {content.sections?.map((section) => (
            <section className="ip-section" key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}

          {content.points && (
            <ul className="ip-points">
              {content.points.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>
          )}

          {content.numbered && (
            <ol className="ip-terms">
              {content.numbered.map((item) => (
                <li key={item.heading}>
                  <h2>{item.heading}</h2>
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
          )}

          {content.faqs && (
            <div className="ip-faq">
              {content.faqs.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          )}

          {content.contact && (
            <section className="ip-contact">
              <h2>Email support</h2>
              <a className="ip-btn" href={`mailto:${content.contact.email}`}>
                {content.contact.email}
              </a>
              <h3>Please include</h3>
              <ul>
                {content.contact.checklist.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </main>
  );
}
