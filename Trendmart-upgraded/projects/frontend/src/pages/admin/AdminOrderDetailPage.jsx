import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Form } from "react-bootstrap";
import { adminService } from "../../services/adminService";
import {
  PageHeader,
  Spinner,
  Icon,
  initials,
} from "../../components/admin/common";
import StatusBadge from "../../components/StatusBadge";
import { useFeedback } from "../../hooks/useFeedback";
import {
  apiErrorMessage,
  capitalize,
  formatDate,
  formatNPR,
  imageUrl,
} from "../../utils/utils";
import "../../css/adminOrders.css";

const STEPS = ["Placed", "Paid", "Processing", "Shipped", "Delivered"];
const STEPS_COD = ["Placed", "Processing", "Shipped", "Delivered"];

const METHOD_LABELS = {
  esewa: "eSewa",
  khalti: "Khalti",
  cod: "Cash on delivery",
};

const stepIndex = (order) => {
  if (order.paymentMethod === "cod") {
    if (order.status === "delivered") return 3;
    if (order.status === "shipped") return 2;
    if (order.status === "processing") return 1;
    return 0;
  }
  if (order.status === "delivered") return 4;
  if (order.status === "shipped") return 3;
  if (order.status === "processing") return 2;
  if (order.paymentStatus === "paid") return 1;
  return 0;
};

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useFeedback();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: () => adminService.getOrder(id),
    retry: false,
  });
  const order = data?.order;
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (order) setStatus(order.status);
  }, [order]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const updateStatus = async () => {
    if (
      status === "cancelled" &&
      !window.confirm(
        "Cancel this order? Stock will be returned. This cannot be undone.",
      )
    )
      return;
    setBusy(true);
    try {
      await adminService.updateOrderStatus(id, { status, note: note || null });
      setNote("");
      showSuccess("Order status updated");
      refresh();
    } catch (error) {
      showError(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    try {
      const result = await adminService.verifyPayment(id);
      showSuccess(
        result.verification.checked
          ? "Payment re-checked with the gateway"
          : "No pending payment to check",
      );
      refresh();
    } catch (error) {
      showError(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      showSuccess("Order number copied");
    } catch {
      showError("Could not copy the order number");
    }
  };

  if (isLoading) return <Spinner />;
  if (isError || !order)
    return (
      <div className="alert alert-danger">
        Order not found. <Link to="/admin/orders">Back</Link>
      </div>
    );

  const locked = order.status === "cancelled";
  const isCod = order.paymentMethod === "cod";
  const unpaid = order.paymentStatus !== "paid" && !isCod;
  const steps = isCod ? STEPS_COD : STEPS;
  const current = stepIndex(order);

  return (
    <>
      <PageHeader
        title={order.orderNumber}
        subtitle={formatDate(order.createdAt, true)}
      >
        <Link to="/admin/orders" className="btn btn-outline-secondary">
          ← Orders
        </Link>
        <button
          type="button"
          className="btn btn-outline-secondary admin-btn-icon"
          onClick={copyNumber}
        >
          <Icon name="copy" size={14} /> Copy
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => window.print()}
        >
          Print
        </button>
      </PageHeader>

      <div className="order-badges">
        <span>
          Order <StatusBadge status={order.status} />
        </span>
        <span>
          Payment <StatusBadge status={order.paymentStatus} />
        </span>
      </div>

      {order.paymentStatus === "paid" && order.status === "cancelled" && (
        <Alert variant="warning">
          {isCod
            ? "This order is cancelled but the cash was already collected. Return the money to the customer."
            : `This order is cancelled but the customer already paid. Refund it from the ${
                order.paymentMethod === "khalti" ? "Khalti" : "eSewa"
              } merchant dashboard.`}
        </Alert>
      )}

      {!locked && (
        <section className="admin-card">
          <ol className="admin-tracker" aria-label="Order progress">
            {steps.map((label, i) => {
              const state =
                i < current ? "done" : i === current ? "current" : "todo";
              return (
                <li
                  key={label}
                  className={state}
                  aria-current={state === "current" ? "step" : undefined}
                >
                  <i>{state === "done" ? "✓" : i + 1}</i>
                  {label}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="admin-grid-main order-layout">
        <div className="admin-col">
          <section className="admin-card">
            <h2>Items ({order.items.length})</h2>
            <div className="admin-table-wrap">
              <table className="admin-table compact admin-table-stack">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Size / Color</th>
                    <th className="text-end">Qty</th>
                    <th className="text-end">Unit price</th>
                    <th className="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="cell-main">
                        <div className="d-flex align-items-center gap-3">
                          {item.images[0] && (
                            <img
                              className="admin-thumb"
                              src={imageUrl(item.images[0])}
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <div>
                            {item.productId ? (
                              <Link
                                to={`/admin/products/${item.productId}/edit`}
                              >
                                <strong>{item.title}</strong>
                              </Link>
                            ) : (
                              <strong>
                                {item.title} <small>(deleted)</small>
                              </strong>
                            )}
                          </div>
                        </div>
                      </td>
                      <td data-label="Size / Color">
                        {item.size} / {capitalize(item.color)}
                      </td>
                      <td data-label="Qty" className="text-end">
                        {item.quantity}
                      </td>
                      <td data-label="Unit price" className="text-end">
                        {formatNPR(item.unitPrice)}
                      </td>
                      <td data-label="Total" className="text-end">
                        <strong>{formatNPR(item.lineTotal)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-totals">
              <div>
                <span>Subtotal</span>
                <span>{formatNPR(order.subtotal)}</span>
              </div>
              <div>
                <span>Shipping</span>
                <span>{formatNPR(order.shippingFee)}</span>
              </div>
              <div className="grand">
                <span>Total ({order.currency})</span>
                <span>{formatNPR(order.totalAmount)}</span>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <h2>Payments</h2>
            {order.payments.length === 0 ? (
              <p className="text-muted mb-0">No payment attempts.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table compact admin-table-stack">
                  <thead>
                    <tr>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Amount</th>
                      <th>Reference</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="cell-main">
                          <strong>{METHOD_LABELS[p.method] || p.method}</strong>
                        </td>
                        <td data-label="Status">
                          <div>
                            <StatusBadge status={p.status} />
                            {p.failureReason && (
                              <small className="text-danger">
                                {p.failureReason}
                              </small>
                            )}
                          </div>
                        </td>
                        <td data-label="Amount">{formatNPR(p.amount)}</td>
                        <td data-label="Reference">
                          <small>
                            {p.gatewayTransactionId || "—"}
                            <br />
                            {p.transactionUuid}
                          </small>
                        </td>
                        <td data-label="Date">
                          <small>{formatDate(p.createdAt, true)}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="admin-col order-side-col">
          <section className="admin-card">
            <h2>Update status</h2>
            {locked ? (
              <p className="text-muted mb-0">
                Cancelled orders cannot be changed.
              </p>
            ) : (
              <>
                <Form.Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mb-2"
                  aria-label="Order status"
                >
                  {[
                    "pending",
                    "processing",
                    "shipped",
                    "delivered",
                    "cancelled",
                  ].map((s) => (
                    <option
                      key={s}
                      value={s}
                      disabled={
                        unpaid &&
                        ["processing", "shipped", "delivered"].includes(s)
                      }
                    >
                      {capitalize(s)}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control
                  className="mb-3"
                  placeholder="Note (optional)"
                  value={note}
                  maxLength={255}
                  onChange={(e) => setNote(e.target.value)}
                />
                <div className="d-flex gap-2 flex-wrap">
                  <Button
                    variant="dark"
                    disabled={busy || status === order.status}
                    onClick={updateStatus}
                  >
                    Update status
                  </Button>
                  {!isCod &&
                    order.payments.some((p) => p.status === "pending") && (
                      <Button
                        variant="outline-secondary"
                        disabled={busy}
                        onClick={verify}
                      >
                        Re-check payment
                      </Button>
                    )}
                </div>
                {unpaid && (
                  <small className="text-muted d-block mt-2">
                    Available after payment is confirmed.
                  </small>
                )}
                {isCod && order.paymentStatus !== "paid" && (
                  <small className="text-muted d-block mt-2">
                    Marked as paid when delivered.
                  </small>
                )}
              </>
            )}
          </section>

          <section className="admin-card">
            <h2>Customer</h2>
            <div className="admin-person">
              <span className="admin-avatar">
                {initials(order.customer.username)}
              </span>
              <div>
                <Link to={`/admin/users/${order.customer.userId}`}>
                  <strong>@{order.customer.username}</strong>
                </Link>
                <small>{order.customer.email}</small>
              </div>
            </div>
            <address className="admin-address">
              <strong>{order.shipping.fullName}</strong>
              <br />
              {order.shipping.address}
              <br />
              {order.shipping.city}, {order.shipping.province}{" "}
              {order.shipping.postalCode}
              <br />
              <a href={`tel:${order.shipping.phone}`}>
                {order.shipping.phone}
              </a>{" "}
              · {order.shipping.email}
            </address>
            {order.notes && <p className="admin-note">Note: {order.notes}</p>}
          </section>

          <section className="admin-card">
            <h2>History</h2>
            <ul className="admin-timeline">
              {order.history.map((h, i) => (
                <li key={i}>
                  <strong>
                    {capitalize(h.status.replace("payment_", "payment "))}
                  </strong>
                  <small>
                    by {h.changedBy} · {formatDate(h.createdAt, true)}
                  </small>
                  {h.note && <small className="text-body">{h.note}</small>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
