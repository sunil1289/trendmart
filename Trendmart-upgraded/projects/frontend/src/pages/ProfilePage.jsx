import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFeedback } from "../hooks/useFeedback";
import { useOrders } from "../hooks/useOrders";
import useWishlistStore from "../stores/wishlistStore";
import BackButton from "../components/BackButton";
import OrderCard from "../components/OrderCard";
import profileIcon from "../assets/icons/profile.svg";
import "../css/profilePage.css";

const PAGE_SIZE = 5;

const toText = (value) =>
  value && typeof value === "object"
    ? Object.values(value).map(toText).join(" ")
    : String(value ?? "");

const searchOrders = (orders, query) => {
  const words = query
    .toLowerCase()
    .replace(/#/g, "")
    .split(/\s+/)
    .filter(Boolean);

  return orders.filter((order) => {
    const text = toText(order).toLowerCase();
    return words.every((word) => text.includes(word));
  });
};

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { showError, showSuccess } = useFeedback();
  const { data, isLoading, isError, refetch } = useOrders(user.userId);
  const savedCount = useWishlistStore((state) => state.ids.length);
  const [loggingOut, setLoggingOut] = useState(false);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const orders = data?.orders || [];
  const results = searchOrders(orders, query);

  const updateQuery = (value) => {
    setQuery(value);
    setVisible(PAGE_SIZE);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      showSuccess("Logout successful");
    } catch (error) {
      showError(error.message);
      setLoggingOut(false);
    }
  };

  const renderOrders = () => {
    if (isLoading) {
      return (
        <div className="orders-list" aria-busy="true">
          <div className="order-skeleton" />
          <div className="order-skeleton" />
          <div className="order-skeleton" />
        </div>
      );
    }

    if (isError) {
      return (
        <div className="orders-message" role="alert">
          <p>Your orders could not be loaded</p>
          <button
            type="button"
            className="profile-cta"
            onClick={() => refetch()}
          >
            Try again
          </button>
        </div>
      );
    }

    if (orders.length === 0) {
      return (
        <div className="orders-message">
          <p>No orders yet</p>
          <Link to="/" className="profile-cta">
            Start shopping
          </Link>
        </div>
      );
    }

    if (results.length === 0) {
      return (
        <div className="orders-message">
          <p>No orders match your search</p>
          <button
            type="button"
            className="profile-cta"
            onClick={() => updateQuery("")}
          >
            Clear search
          </button>
        </div>
      );
    }

    return (
      <>
        <div className="orders-list">
          {results.slice(0, visible).map((order) => (
            <OrderCard key={order.orderId} order={order} />
          ))}
        </div>
        {visible < results.length && (
          <button
            type="button"
            className="orders-more"
            onClick={() => setVisible((count) => count + PAGE_SIZE)}
          >
            Show more
          </button>
        )}
      </>
    );
  };

  return (
    <div className="profile-page">
      <BackButton />

      <header className="profile-header">
        <img
          src={user.avatarUrl || profileIcon}
          alt=""
          className="profile-avatar"
          width={56}
          height={56}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = profileIcon;
          }}
        />
        <div className="profile-identity">
          <h1>{user.username}</h1>
          <p>{user.email || "No email found"}</p>
        </div>
        <button
          type="button"
          className="profile-logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
      </header>

      <nav className="profile-links" aria-label="Account shortcuts">
        <Link to="/checkout">Checkout</Link>
        <Link to="/wishlist">
          Wishlist{savedCount > 0 && ` (${savedCount})`}
        </Link>
        <Link to="/">Continue shopping</Link>
      </nav>

      <section aria-labelledby="orders-title">
        <div className="orders-toolbar">
          <h2 id="orders-title">Order history</h2>
          {orders.length > 0 && (
            <input
              type="search"
              className="orders-search"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder="Search your orders"
              aria-label="Search your orders"
            />
          )}
        </div>
        {query && results.length > 0 && (
          <p className="orders-count" role="status">
            {results.length} of {orders.length} orders
          </p>
        )}
        {renderOrders()}
      </section>
    </div>
  );
}
