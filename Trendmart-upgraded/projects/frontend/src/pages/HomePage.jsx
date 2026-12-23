import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import HomeWomen from "../assets/imgs/home_women.svg";
import HomeMen from "../assets/imgs/home_men.svg";
import HomeVideo from "../assets/videos/trendmart.mp4";
import { useProducts } from "../hooks/useProducts";
import { useCategories } from "../hooks/useCategories";
import { ProductCard } from "../components/ProductCard";
import ClothesRail from "../components/ClothesRail";
import OrderHistoryButton from "../components/OrderHistoryButton";
import { imageUrl } from "../utils/utils";
import {
  SHOP_SECTION_ID,
  categoriesOf,
  categoryPath,
  sectionPath,
  subcategoriesOf,
  subcategoryPath,
} from "../utils/catalog";
import "../css/homepage.css";
import "../css/storefront.css";

const ICON_PATHS = {
  truck:
    "M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  shield:
    "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z",
  box: "m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9",
  undo: "M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3",
};

const TRUST = [
  { icon: "truck", title: "Delivery across Nepal" },
  { icon: "shield", title: "Secure payment" },
  { icon: "box", title: "Track your orders" },
  { icon: "undo", title: "Easy cancellation" },
];

const GENDERS = [
  { key: "women", label: "Women", image: HomeWomen },
  { key: "men", label: "Men", image: HomeMen },
];

function TrustIcon({ name }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function ProductSection({ title, subtitle, products, loading, alt = false }) {
  if (!loading && !products.length) return null;

  return (
    <section
      className={`home-section reveal ${alt ? "home-section-alt" : ""}`}
      aria-label={title}
    >
      <div className="home-section-header">
        <div>
          <h2 className="home-section-title">{title}</h2>
          {subtitle && <p className="home-section-sub">{subtitle}</p>}
        </div>
      </div>
      <div className="home-products-grid">
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="product-skeleton" aria-hidden="true" />
            ))
          : products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                useVisualEffect={false}
              />
            ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { data: arrivals = [], isLoading: arrivalsLoading } = useProducts({
    isNew: true,
    limit: 8,
  });
  const { data: affordable = [], isLoading: affordableLoading } = useProducts({
    sort: "price_asc",
    inStock: true,
    limit: 8,
  });
  const { data: categories = [], isLoading: categoriesLoading } =
    useCategories();
  const rootRef = useRef(null);
  const { hash, key: locationKey } = useLocation();
  const ready = !arrivalsLoading && !affordableLoading && !categoriesLoading;
  const otherCategories = categoriesOf(categories, "other");

  useEffect(() => {
    if (hash !== `#${SHOP_SECTION_ID}` || !ready) return undefined;
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(SHOP_SECTION_ID)
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [hash, locationKey, ready]);

  useEffect(() => {
    const nodes = rootRef.current
      ? rootRef.current.querySelectorAll(".reveal:not(.in-view)")
      : [];

    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("in-view"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -40px 0px" },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [arrivals.length, affordable.length, categories.length]);

  const quickLinks = GENDERS.flatMap(({ key, label }) =>
    subcategoriesOf(categoriesOf(categories, key))
      .filter((sub) => sub.productCount > 0)
      .slice(0, 5)
      .map((sub) => ({
        id: `${key}-${sub.id}`,
        to: subcategoryPath(key, sub),
        text: `${label} · ${sub.name}`,
      })),
  );

  return (
    <div className="home" ref={rootRef}>
      <ClothesRail products={arrivals} />

      <section className="hero">
        <div className="hero-main">
          <video
            className="hero-video"
            autoPlay
            loop
            muted
            playsInline
            preload="none"
          >
            <source src={HomeVideo} type="video/mp4" />
          </video>
          <div className="hero-overlay">
            <div className="hero-content">
              <OrderHistoryButton />
              <h1 className="hero-title">TRENDMART</h1>
              <p className="hero-slogan">Wear it your way</p>
            </div>

            <div className="hero-side">
              {GENDERS.map(({ key }) => (
                <Link key={key} to={sectionPath(key)} className="shine-btn">
                  View all {key === "women" ? "women's" : "men's"} clothes
                  <span className="shine-star" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {quickLinks.length > 0 && (
          <nav className="quick-links" aria-label="Popular categories">
            {quickLinks.map((link) => (
              <Link key={link.id} to={link.to}>
                {link.text}
              </Link>
            ))}
          </nav>
        )}
      </section>

      <ProductSection
        title="New arrivals"
        subtitle="The latest pieces added to the store."
        products={arrivals}
        loading={arrivalsLoading}
      />

      <ProductSection
        title="Affordable picks"
        subtitle="Our lowest-priced pieces that are in stock right now."
        products={affordable}
        loading={affordableLoading}
        alt
      />

      <section
        id={SHOP_SECTION_ID}
        className="home-section reveal"
        aria-label="Shop by category"
      >
        <div className="home-section-header">
          <div>
            <h2 className="home-section-title">Shop by category</h2>
            <p className="home-section-sub">
              Pick a collection and browse by type.
            </p>
          </div>
        </div>
        <div className="shop-split">
          {GENDERS.map(({ key, label, image }) => (
            <article className="shop-tile" key={key}>
              <Link
                to={sectionPath(key)}
                className="shop-tile-media"
                aria-label={`Shop ${label}`}
              >
                <img src={image} alt="" loading="lazy" />
              </Link>
              <div className="shop-tile-body">
                <h3>{label}</h3>
                <div className="shop-tile-links">
                  {subcategoriesOf(categoriesOf(categories, key)).map((sub) => (
                    <Link key={sub.id} to={subcategoryPath(key, sub)}>
                      {sub.name}
                    </Link>
                  ))}
                </div>
                <Link to={sectionPath(key)} className="shop-tile-cta">
                  Shop all {label.toLowerCase()}
                </Link>
              </div>
            </article>
          ))}
        </div>

        {otherCategories.length > 0 && (
          <div className="shop-more">
            {otherCategories.map((category) => {
              const cover = category.subcategories.find(
                (sub) => sub.imageUrl,
              )?.imageUrl;
              return (
                <article className="shop-tile" key={category.id}>
                  <Link
                    to={categoryPath(category)}
                    className="shop-tile-media"
                    aria-label={`Shop ${category.name}`}
                  >
                    {cover ? (
                      <img src={imageUrl(cover)} alt="" loading="lazy" />
                    ) : (
                      <span>{category.name.charAt(0)}</span>
                    )}
                  </Link>
                  <div className="shop-tile-body">
                    <h3>{category.name}</h3>
                    <div className="shop-tile-links">
                      {category.subcategories.map((sub) => (
                        <Link key={sub.id} to={subcategoryPath("other", sub)}>
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                    <Link to={categoryPath(category)} className="shop-tile-cta">
                      View category
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="marquee" aria-label="Why shop with us">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              className="marquee-group"
              aria-hidden={copy === 1 ? "true" : undefined}
            >
              {[...TRUST, ...TRUST].map((item, i) => (
                <li
                  key={`${item.title}-${i}`}
                  className={`marquee-item ${i >= TRUST.length ? "is-repeat" : ""}`}
                  aria-hidden={i >= TRUST.length ? "true" : undefined}
                >
                  <span className="marquee-icon">
                    <TrustIcon name={item.icon} />
                  </span>
                  <strong>{item.title}</strong>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>
    </div>
  );
}