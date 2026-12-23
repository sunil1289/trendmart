import { Link } from "react-router-dom";
import "../css/orderHistoryButton.css";

export default function OrderHistoryButton() {
  return (
    <Link
      to="/profile?tab=orders"
      className="order-btn"
      aria-label="View order history"
      data-tooltip="Order history"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3.5 2" />
      </svg>
    </Link>
  );
}