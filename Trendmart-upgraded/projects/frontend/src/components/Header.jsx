import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ShopTitle } from "../assets/Icons";
import CartSidebar from "./CartSidebar";
import UserAccount from "./UserAccount";
import useCartStore from "../stores/cartStore";
import useWishlistStore from "../stores/wishlistStore";
import { useCategories } from "../hooks/useCategories";
import { SECTIONS } from "../config";
import {
  SHOP_SECTION_ID,
  categoriesOf,
  categoryPath,
  sectionPath,
  subcategoryPath,
} from "../utils/catalog";
import "../css/header.css";
import "../css/storefront.css";

const MOBILE_BREAKPOINT = 1180;

const ALL_CATEGORIES_PATH = `/#${SHOP_SECTION_ID}`;

const INFO_LINKS = [
  { to: "/about-us", label: "About Us" },
  { to: "/contact-us", label: "Contact Us" },
];

function Icon({ name, size = 22 }) {
  const paths = {
    search: (
      <path d="m21 21-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />
    ),
    bag: (
      <path d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
    ),
    heart: (
      <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
    ),
    user: (
      <path d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
    ),
    grid: (
      <path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" />
    ),
    chevron: <path d="m19.5 8.25-7.5 7.5-7.5-7.5" />,
    arrow: <path d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function SearchForm({ value, onChange, onSubmit, autoFocus, className = "" }) {
  return (
    <form
      className={`hd-search ${className}`}
      onSubmit={onSubmit}
      role="search"
    >
      <Icon name="search" size={18} />
      <input
        type="search"
        placeholder="Search products"
        aria-label="Search products"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoFocus={autoFocus}
      />
    </form>
  );
}

function CategoryGroups({ section, categories, linkClass, titleClass }) {
  const showTitles = section.key === "other" || categories.length > 1;

  return categories.map((category) => (
    <div key={category.id} className="hd-group">
      {showTitles && (
        <Link to={categoryPath(category)} className={titleClass}>
          {category.name}
        </Link>
      )}
      <div className="hd-group-links">
        {category.subcategories.map((sub) => (
          <Link
            key={sub.id}
            to={subcategoryPath(section.key, sub)}
            className={linkClass}
          >
            {sub.name}
          </Link>
        ))}
      </div>
    </div>
  ));
}

function MobileSection({ section, categories, open, onToggle, index }) {
  return (
    <div
      className={`hd-menu-group ${open ? "open" : ""}`}
      style={{ "--i": index }}
    >
      <button
        type="button"
        className="hd-menu-toggle"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span>{section.label}</span>
        <Icon name="chevron" size={20} />
      </button>

      <div className="hd-menu-panel">
        <div className="hd-menu-panel-inner">
          <Link
            to={sectionPath(section.key)}
            className="hd-menu-sublink hd-menu-sublink-all"
          >
            {section.key === "other" ? "View all" : `View all ${section.label}`}
            <Icon name="arrow" size={16} />
          </Link>
          <CategoryGroups
            section={section}
            categories={categories}
            linkClass="hd-menu-sublink"
            titleClass="hd-menu-group-title"
          />
          {categories.length === 0 && (
            <p className="hd-empty">No categories yet</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [activeSection, setActiveSection] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const closeTimer = useRef(null);
  const accountRef = useRef(null);

  const itemCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0),
  );
  const fetchCart = useCartStore((state) => state.fetchCart);
  const wishlistCount = useWishlistStore((state) => state.ids.length);
  const { data: categories = [] } = useCategories();
  const pinned = useRef("");

  useEffect(() => {
    if (isAuthenticated) fetchCart().catch(() => {});
  }, [isAuthenticated, fetchCart]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setShowAccount(false);
    setActiveSection("");
    pinned.current = "";
  }, [location.key]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > MOBILE_BREAKPOINT) setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!showAccount) return undefined;

    const onPointerDown = (event) => {
      if (!accountRef.current?.contains(event.target)) setShowAccount(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setShowAccount(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showAccount]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!activeSection) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeNow();
    };
    const onPointerDown = (event) => {
      if (!event.target.closest(".hd")) closeNow();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [activeSection]);

  const openSection = (key) => {
    clearTimeout(closeTimer.current);
    if (pinned.current !== key) pinned.current = "";
    setActiveSection(key);
  };

  const closeNow = () => {
    clearTimeout(closeTimer.current);
    pinned.current = "";
    setActiveSection("");
  };

  const closeSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(closeNow, 200);
  };

  const togglePinned = (key) => {
    if (pinned.current === key) {
      closeNow();
      return;
    }
    openSection(key);
    pinned.current = key;
  };

  const onHover = (key) => (event) => {
    if (event.pointerType === "mouse") openSection(key);
  };

  const onLeave = (event) => {
    if (event.pointerType === "mouse") closeSoon();
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const term = searchTerm.trim();
    if (!term) return;
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleShowCart = () => {
    setMenuOpen(false);
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setShowCart(true);
  };

  const toggleMenu = () => {
    setShowAccount(false);
    setMenuOpen((open) => !open);
  };

  const active = SECTIONS.find((section) => section.key === activeSection);
  const activeCategories = categoriesOf(categories, activeSection);
  const grouped = activeSection === "other" || activeCategories.length > 1;
  const initial = user?.username?.charAt(0)?.toUpperCase() || "U";

  return (
    <header
      className={`hd ${scrolled ? "hd-scrolled" : ""} ${active ? "hd-mega-open" : ""} ${menuOpen ? "hd-menu-is-open" : ""}`}
    >
      <div className="hd-bar">
        <div className="hd-left">
          <Link to="/" className="hd-logo" aria-label="TrendMart home">
            <ShopTitle />
          </Link>

          <nav className="hd-nav" aria-label="Main">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `hd-nav-link ${isActive ? "active" : ""}`
              }
            >
              Home
            </NavLink>

            {SECTIONS.map((section) => {
              const isOpen = activeSection === section.key;
              const isCurrent =
                location.pathname.split("/")[1] === section.key;
              const linkClass = `hd-nav-link ${isOpen || isCurrent ? "active" : ""}`;
              return (
                <div
                  key={section.key}
                  className="hd-nav-item"
                  onPointerEnter={onHover(section.key)}
                  onPointerLeave={onLeave}
                >
                  {section.key === "other" ? (
                    <button
                      type="button"
                      className={`${linkClass} hd-nav-button`}
                      onClick={() => togglePinned(section.key)}
                      aria-haspopup="true"
                      aria-expanded={isOpen}
                    >
                      {section.label}
                      <Icon name="chevron" size={14} />
                    </button>
                  ) : (
                    <Link
                      to={sectionPath(section.key)}
                      className={linkClass}
                      onFocus={() => openSection(section.key)}
                      aria-haspopup="true"
                      aria-expanded={isOpen}
                    >
                      {section.label}
                    </Link>
                  )}
                </div>
              );
            })}

            {INFO_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `hd-nav-link ${isActive ? "active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hd-right">
          <SearchForm
            className="hd-desktop-search"
            value={searchTerm}
            onChange={setSearchTerm}
            onSubmit={handleSearch}
          />

          <Link
            to={ALL_CATEGORIES_PATH}
            className="hd-all-link"
            aria-label="View all categories"
            data-tooltip="Categories"
          >
            <Icon name="grid" size={20} />
          </Link>

          <Link
            to="/wishlist"
            className="hd-icon-btn hd-wish-btn"
            aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`}
            data-tooltip="Favourites"
          >
            <Icon name="heart" />
            {wishlistCount > 0 && (
              <span key={wishlistCount} className="hd-badge">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            className="hd-icon-btn hd-cart-btn"
            onClick={handleShowCart}
            aria-label={`Open basket${itemCount ? `, ${itemCount} items` : ""}`}
            data-tooltip="Cart"
          >
            <Icon name="bag" />
            {itemCount > 0 && (
              <span key={itemCount} className="hd-badge">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </button>

          {isAuthenticated ? (
            <div className="hd-account" ref={accountRef}>
              <button
                type="button"
                className={`hd-avatar-btn ${showAccount ? "is-active" : ""}`}
                onClick={() => {
                  setMenuOpen(false);
                  setShowAccount((open) => !open);
                }}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={showAccount}
              >
                <span className="hd-avatar">{initial}</span>
              </button>
              {showAccount && (
                <UserAccount onClose={() => setShowAccount(false)} />
              )}
            </div>
          ) : (
            <Link to="/login" className="hd-login-link">
              <Icon name="user" size={20} />
              <span className="hd-login-text">Log in</span>
            </Link>
          )}

          <button
            type="button"
            className={`hd-burger ${menuOpen ? "is-open" : ""}`}
            onClick={toggleMenu}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="hd-mobile-menu"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {active && (
        <div
          className="hd-mega"
          onPointerEnter={onHover(activeSection)}
          onPointerLeave={onLeave}
        >
          <div className="hd-mega-inner">
            <div className="hd-mega-intro">
              <span className="hd-mega-eyebrow">Shop</span>
              <h3>{active.label}</h3>
              <Link to={sectionPath(active.key)} className="hd-mega-all">
                {active.key === "other" ? "View all" : `View all ${active.label}`}
                <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className={`hd-mega-grid ${grouped ? "is-grouped" : ""}`}>
              <CategoryGroups
                section={active}
                categories={activeCategories}
                linkClass="hd-mega-link"
                titleClass="hd-mega-title"
              />
              {activeCategories.length === 0 && (
                <p className="hd-empty">No categories yet</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div
        className={`hd-backdrop ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
      />

      <div
        id="hd-mobile-menu"
        className={`hd-menu ${menuOpen ? "open" : ""}`}
        aria-hidden={!menuOpen}
      >
        <div className="hd-menu-body">
          <SearchForm
            value={searchTerm}
            onChange={setSearchTerm}
            onSubmit={handleSearch}
          />

          <Link
            to={ALL_CATEGORIES_PATH}
            className="hd-btn hd-btn-ghost hd-menu-all"
          >
            <Icon name="grid" size={18} />
            View all categories
          </Link>

          <div className="hd-menu-nav">
            <Link
              to="/"
              className="hd-menu-toggle hd-menu-link"
              style={{ "--i": 0 }}
            >
              Home
            </Link>

            {SECTIONS.map((section, index) => (
              <MobileSection
                key={section.key}
                index={index + 1}
                section={section}
                categories={categoriesOf(categories, section.key)}
                open={openGroup === section.key}
                onToggle={() =>
                  setOpenGroup((current) =>
                    current === section.key ? "" : section.key,
                  )
                }
              />
            ))}

            {INFO_LINKS.map((link, index) => (
              <Link
                key={link.to}
                to={link.to}
                className="hd-menu-toggle hd-menu-link"
                style={{ "--i": SECTIONS.length + index + 1 }}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="hd-menu-foot">
          {isAuthenticated ? (
            <Link to="/profile" className="hd-menu-account">
              <span className="hd-avatar">{initial}</span>
              <span className="hd-menu-account-text">
                <strong>{user?.username}</strong>
                <small>View your profile</small>
              </span>
              <Icon name="arrow" size={18} />
            </Link>
          ) : (
            <div className="hd-menu-auth">
              <Link to="/login" className="hd-btn hd-btn-primary">
                Log in
              </Link>
              <Link to="/register" className="hd-btn hd-btn-ghost">
                Create account
              </Link>
            </div>
          )}
        </div>
      </div>

      <CartSidebar show={showCart} onClose={() => setShowCart(false)} />
    </header>
  );
}