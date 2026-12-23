

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFeedback } from "../hooks/useFeedback";
import { useOrders } from "../hooks/useOrders";
import OrderCard from "../components/OrderCard";
import profileIcon from "../assets/icons/profile.svg";

import "../css/profilePage.css";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { showError, showSuccess } = useFeedback();
  const navigate = useNavigate();
  const { data, isLoading } = useOrders(user.userId);
  const [loggingOut, setLoggingOut] = useState(false);
  const orders = data?.orders || [];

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

  const handleCheckout = () => {
    navigate("/checkout");
  };

  return (
    <main className="profile-page">
      <section className="profile-container" aria-label="Your profile">
        <div className="profile-card">
          <div className="profile-banner" aria-hidden="true" />

          <div className="profile-avatar-container">
            <img
              src={user.avatarUrl || profileIcon}
              alt={`${user.username}'s avatar`}
              className="profile-avatar"
              width={96}
              height={96}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = profileIcon;
              }}
            />
          </div>

          <div className="user-data-container">
            <h1 className="profile-username">{user.username}</h1>
            <p className="profile-email">{user.email || "No email found"}</p>
          </div>

          <div className="profile-buttons-containers">
            <div className="group-button-container">
              <button
                type="button"
                onClick={handleCheckout}
                className="profile-checkout-button"
              >
                Checkout
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="user-logout-button"
                disabled={loggingOut}
              >
                {loggingOut ? "Logging out…" : "Logout"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        className="orders-history-section"
        aria-labelledby="orders-title"
      >
        <div className="orders-history-header">
          <h2 id="orders-title" className="orders-history-title">
            Orders history
          </h2>
          {orders.length > 0 && (
            <span className="orders-count">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="orders-section" aria-busy="true">
            <div className="order-skeleton" />
            <div className="order-skeleton" />
          </div>
        ) : orders.length > 0 ? (
          <div className="orders-section">
            {orders.map((order) => (
              <OrderCard key={order.orderId} order={order} />
            ))}
          </div>
        ) : (
          <div className="empty-orders-section">
            <p>No orders made yet</p>
            <p className="empty-orders-hint">
              When you place an order, it will show up here.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
