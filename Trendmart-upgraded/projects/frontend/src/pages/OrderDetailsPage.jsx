
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-bootstrap";
import { Loading } from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import NoFoundPage from "./NoFoundPage";
import { useOrderById } from "../hooks/useOrders";
import { useFeedback } from "../hooks/useFeedback";
import { orderService } from "../services/orderService";
import { paymentService } from "../services/paymentService";
import {
  apiErrorMessage,
  formatDate,
  formatNPR,
  imageUrl,
  capitalize,
} from "../utils/utils";
import esewaLogo from "../assets/icons/esewa.png";
import khaltiLogo from "../assets/icons/khalti.png";
import "../css/storefront.css";
import "../css/orderDetails.css"; // keep AFTER storefront.css so it wins

const PAYMENT_MESSAGES = {
  success: {
    variant: "success",
    text: "Payment received and verified. Thank you! We will process your order shortly.",
  },
  pending: {
    variant: "info",
    text: 'Your payment is still being confirmed by the payment provider. Use "Check payment status" in a moment.',
  },
  failed: {
    variant: "danger",
    text: "The payment could not be completed. You have not been charged for a failed payment. You can try again below.",
  },
  cancelled: {
    variant: "warning",
    text: "The payment was cancelled. You can try again below or cancel the order.",
  },
};

const TRACK_STEPS = ["Placed", "Paid", "Processing", "Shipped", "Delivered"];
const TRACK_STEPS_COD = ["Placed", "Processing", "Shipped", "Delivered"];

const METHOD_LABELS = {
  esewa: "eSewa",
  khalti: "Khalti",
  cod: "Cash on delivery",
};

/** Maps backend status values onto the tracker (COD has no "Paid" step). */
function trackerIndex(order) {
  const status = String(order.status || "").toLowerCase();
  const isCod = order.paymentMethod === "cod";

  if (isCod) {
    if (["delivered", "completed"].includes(status)) return 3;
    if (["shipped", "out_for_delivery"].includes(status)) return 2;
    if (["processing", "confirmed"].includes(status)) return 1;
    return 0;
  }
  if (["delivered", "completed"].includes(status)) return 4;
  if (["shipped", "out_for_delivery"].includes(status)) return 3;
  if (["processing", "confirmed"].includes(status)) return 2;
  if (order.paymentStatus === "paid") return 1;
  return 0;
}

export default function OrderDetailsPage() {
  const { orderId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { showError, showSuccess, showInfo } = useFeedback();
  const [busy, setBusy] = useState(false);
  const paymentFlag = searchParams.get("payment");

  const { data, isLoading, isError, refetch } = useOrderById(orderId);
  const { data: methods } = useQuery({
    queryKey: ["paymentMethods"],
    queryFn: paymentService.fetchMethods,
    staleTime: 60000,
  });
  const order = data?.order;

  // After returning from a gateway make sure the list page does not show stale data
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["userOrders"] });
  }, [queryClient, paymentFlag]);

  const refresh = async () => {
    await refetch();
    queryClient.invalidateQueries({ queryKey: ["userOrders"] });
  };

  const handlePay = async (method) => {
    setBusy(true);
    try {
      const payment = await paymentService.initiate({
        orderId: Number(orderId),
        method,
      });
      paymentService.redirectToGateway(payment);
    } catch (error) {
      showError(apiErrorMessage(error, "Could not start the payment"));
      setBusy(false);
      refresh();
    }
  };

  const handleVerify = async () => {
    setBusy(true);
    try {
      const result = await paymentService.verify(Number(orderId));
      await refresh();
      setSearchParams({});
      if (result.checked === 0)
        showInfo("There is no pending payment to check");
      else showSuccess("Payment status refreshed");
    } catch (error) {
      showError(apiErrorMessage(error, "Could not check the payment"));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (
      !window.confirm(
        "Cancel this order? The items will be released back to stock.",
      )
    )
      return;
    setBusy(true);
    try {
      await orderService.cancelOrder(orderId);
      await refresh();
      queryClient.invalidateQueries({ queryKey: ["products"] });
      showSuccess("Order cancelled");
    } catch (error) {
      showError(apiErrorMessage(error, "Could not cancel the order"));
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      showSuccess("Order number copied");
    } catch {
      showError("Could not copy the order number");
    }
  };

  if (isLoading) return <Loading />;
  if (isError || !order) return <NoFoundPage />;

  const message = paymentFlag ? PAYMENT_MESSAGES[paymentFlag] : null;
  const hasPendingAttempt = order.payments.some((p) => p.status === "pending");
  const noMethods = methods && !methods.esewa && !methods.khalti;
  const isCod = order.paymentMethod === "cod";
  const steps = isCod ? TRACK_STEPS_COD : TRACK_STEPS;
  const showVerify = !isCod && hasPendingAttempt;

  return (
    <main className="order-details-page">
      <Link to="/profile" className="home-link order-back">
        ← Back to my account
      </Link>

      <header className="order-details-header">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <p className="order-placed">
            Placed on {formatDate(order.createdAt, true)}
          </p>
          <div className="order-header-tools">
            <button type="button" className="order-tool" onClick={handleCopy}>
              Copy order number
            </button>
            <button
              type="button"
              className="order-tool"
              onClick={() => window.print()}
            >
              Print invoice
            </button>
          </div>
        </div>
        <div className="order-details-badges">
          <span className="order-badge-pair">
            <span>Order</span>
            <StatusBadge status={order.status} />
          </span>
          <span className="order-badge-pair">
            <span>Payment</span>
            <StatusBadge status={order.paymentStatus} />
          </span>
        </div>
      </header>

      <p className="print-brand">TRENDMART · Invoice</p>

      {order.status === "cancelled" ? (
        <div className="order-cancelled-banner" role="status">
          <strong>This order was cancelled.</strong>
          <span>Items have been released back to stock.</span>
        </div>
      ) : (
        <ol className="order-tracker" aria-label="Order progress">
          {steps.map((label, i) => {
            const current = trackerIndex(order);
            const state =
              i < current ? "done" : i === current ? "current" : "todo";
            return (
              <li
                key={label}
                className={`tracker-step ${state}`}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span className="tracker-dot" aria-hidden="true">
                  {state === "done" ? "✓" : i + 1}
                </span>
                <span className="tracker-label">{label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {message && (
        <Alert variant={message.variant} role="status">
          {message.text}
        </Alert>
      )}

      {isCod &&
        order.paymentStatus !== "paid" &&
        order.status !== "cancelled" && (
          <Alert variant="info" role="status">
            <strong>Cash on delivery.</strong> Please pay{" "}
            {formatNPR(order.totalAmount)} in cash when your order arrives.
          </Alert>
        )}

      {order.paymentStatus === "paid" && order.status === "cancelled" && (
        <Alert variant="warning">
          {isCod
            ? "This order was cancelled after the cash was collected. Please contact support@trendmart.com about your refund."
            : "This order was cancelled after it was paid. Please contact support@trendmart.com about your refund."}
        </Alert>
      )}

      {(order.canPay || order.canCancel) && (
        <section className="order-actions" aria-label="Order actions">
          {order.canPay && (
            <div className="order-pay">
              <strong className="order-pay-label">
                Pay {formatNPR(order.totalAmount)} with
              </strong>
              <div className="order-pay-buttons">
                {methods?.esewa && (
                  <button
                    type="button"
                    className="btn-tm btn-tm-primary"
                    disabled={busy}
                    onClick={() => handlePay("esewa")}
                  >
                    <img src={esewaLogo} alt="" width={22} height={22} /> eSewa
                  </button>
                )}
                {methods?.khalti && (
                  <button
                    type="button"
                    className="btn-tm btn-tm-primary"
                    disabled={busy}
                    onClick={() => handlePay("khalti")}
                  >
                    <img src={khaltiLogo} alt="" width={22} height={22} />{" "}
                    Khalti
                  </button>
                )}
              </div>
              {noMethods && (
                <span className="order-pay-error" role="alert">
                  No payment method is available.
                </span>
              )}
            </div>
          )}

          <div className="order-secondary-actions">
            {showVerify && (
              <button
                type="button"
                className="btn-tm btn-tm-outline"
                disabled={busy}
                onClick={handleVerify}
              >
                {busy ? "Checking…" : "Check payment status"}
              </button>
            )}
            {order.canCancel && (
              <button
                type="button"
                className="btn-tm btn-tm-danger"
                disabled={busy}
                onClick={handleCancel}
              >
                Cancel order
              </button>
            )}
          </div>
        </section>
      )}

      <div className="order-details-grid">
        <section className="order-box order-items-box">
          <h2>Items</h2>

          <div className="order-table-wrapper">
            <table className="order-items-table">
              <thead>
                <tr>
                  <th>
                    <span className="visually-hidden">Image</span>
                  </th>
                  <th>Product</th>
                  <th>Size / Color</th>
                  <th className="text-end">Qty</th>
                  <th className="text-end">Price</th>
                  <th className="text-end">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="order-item-image-cell">
                      {item.images[0] && (
                        <img
                          src={imageUrl(item.images[0])}
                          alt=""
                          className="order-item-thumb"
                          loading="lazy"
                        />
                      )}
                    </td>
                    <td className="order-item-name">
                      <span className="order-item-title">{item.title}</span>
                      {item.brand ? <small>{item.brand}</small> : null}
                    </td>
                    <td data-label="Size / Color">
                      {item.size} / {capitalize(item.color)}
                    </td>
                    <td data-label="Qty" className="text-end">
                      {item.quantity}
                    </td>
                    <td data-label="Price" className="text-end">
                      {formatNPR(item.unitPrice)}
                    </td>
                    <td
                      data-label="Total"
                      className="text-end order-line-total"
                    >
                      {formatNPR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="order-totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatNPR(order.subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>
                {order.shippingFee > 0 ? formatNPR(order.shippingFee) : "Free"}
              </dd>
            </div>
            <div className="order-grand-total">
              <dt>Total</dt>
              <dd>{formatNPR(order.totalAmount)}</dd>
            </div>
          </dl>
        </section>

        <aside className="order-side">
          <section className="order-box">
            <h2>Delivery</h2>
            <address className="order-address">
              <strong>{order.shipping.fullName}</strong>
              {order.shipping.address}
              <br />
              {order.shipping.city}, {order.shipping.province}{" "}
              {order.shipping.postalCode}
              <br />
              <a href={`tel:${order.shipping.phone}`}>{order.shipping.phone}</a>
              <br />
              {order.shipping.email}
            </address>
            {order.notes && <p className="order-note">Note: {order.notes}</p>}
          </section>

          <section className="order-box">
            <h2>Payments</h2>
            {order.payments.length === 0 && (
              <p className="order-empty">No payment attempt yet.</p>
            )}
            {order.payments.map((payment) => (
              <div key={payment.id} className="payment-row">
                <div className="payment-row-top">
                  <strong>
                    {METHOD_LABELS[payment.method] || payment.method}
                  </strong>
                  <StatusBadge status={payment.status} />
                </div>
                <div className="payment-row-meta">
                  {formatNPR(payment.amount)} ·{" "}
                  {formatDate(payment.createdAt, true)}
                </div>
                {payment.gatewayTransactionId && (
                  <small className="payment-ref">
                    Ref: {payment.gatewayTransactionId}
                  </small>
                )}
                {payment.failureReason && (
                  <small className="payment-failure">
                    {payment.failureReason}
                  </small>
                )}
              </div>
            ))}
          </section>

          <section className="order-box">
            <h2>Order history</h2>
            <ol className="order-timeline">
              {order.history.map((entry, index) => (
                <li key={index}>
                  <strong>
                    {capitalize(entry.status.replace("payment_", "payment "))}
                  </strong>
                  <small>{formatDate(entry.createdAt, true)}</small>
                  {entry.note && (
                    <small className="order-timeline-note">{entry.note}</small>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section className="order-box order-help">
            <h2>Need help?</h2>
            <p>
              Questions about this order? Our team replies within one working
              day.
            </p>
            <a
              className="btn-tm btn-tm-outline"
              href={`mailto:support@trendmart.com?subject=${encodeURIComponent(`Help with order ${order.orderNumber}`)}`}
            >
              Email support
            </a>
          </section>
        </aside>
      </div>
    </main>
  );
}
