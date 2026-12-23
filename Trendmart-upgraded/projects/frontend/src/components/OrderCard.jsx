import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import { formatDate, formatNPR, imageUrl } from "../utils/utils";
import "../css/orderCard.css";

const BagIcon = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 7h12l1 13H5L6 7Z" />
    <path d="M9 7a3 3 0 0 1 6 0" />
  </svg>
);

/** One row in the order history. Data comes from the list endpoint, details open on their own page. */
export default function OrderCard({ order }) {
  const itemLabel = `${order.totalItems} ${order.totalItems === 1 ? "item" : "items"}`;
  const payOnDelivery =
    order.paymentMethod === "cod" && order.paymentStatus === "pending";

  return (
    <article className="order-card">
      <div className="order-card-thumb">
        {order.previewImage ? (
          <img
            src={imageUrl(order.previewImage)}
            alt=""
            loading="lazy"
            width={72}
            height={92}
          />
        ) : (
          <BagIcon />
        )}
      </div>

      <div className="order-card-main">
        <div className="order-card-title">
          <strong>{order.orderNumber}</strong>
          <time className="order-card-date" dateTime={order.createdAt}>
            {formatDate(order.createdAt)}
          </time>
        </div>

        <p className="order-card-sub">
          {order.previewTitle}
          {order.totalItems > 1 ? " and more" : ""}
          <span className="order-card-dot" aria-hidden="true">
            {" "}
            ·{" "}
          </span>
          <span className="order-card-items">{itemLabel}</span>
        </p>

        <div className="order-card-badges">
          <span className="order-card-badge">
            <span className="order-card-badge-label">Order</span>
            <StatusBadge status={order.status} />
          </span>
          <span className="order-card-badge">
            <span className="order-card-badge-label">Payment</span>
            {payOnDelivery ? (
              <span className="status-badge">Pay on delivery</span>
            ) : (
              <StatusBadge status={order.paymentStatus} />
            )}
          </span>
        </div>
      </div>

      <div className="order-card-side">
        <div className="order-card-total">{formatNPR(order.totalAmount)}</div>
        {/* Stretched link: the whole card is clickable, one tab stop */}
        <Link
          to={`/orders/${order.orderId}`}
          className="order-card-link"
          aria-label={`View details for order ${order.orderNumber}`}
        >
          View details
        </Link>
      </div>
    </article>
  );
}
