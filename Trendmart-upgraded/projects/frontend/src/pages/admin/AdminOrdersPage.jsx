import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Form } from "react-bootstrap";
import { useDebounced } from "../../hooks/useDebounced";
import { adminService } from "../../services/adminService";
import {
  PageHeader,
  Pager,
  TableSkeleton,
  EmptyState,
  ExportButton,
  downloadCsv,
} from "../../components/admin/common";
import StatusBadge from "../../components/StatusBadge";
import { formatDate, formatNPR } from "../../utils/utils";
import "../../css/adminOrders.css";

const TABS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const METHOD_LABELS = {
  esewa: "eSewa",
  khalti: "Khalti",
  cod: "Cash on delivery",
};

export default function AdminOrdersPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const params = {
    page,
    pageSize: 20,
    search: debounced || undefined,
    status: status || undefined,
    paymentStatus: paymentStatus || undefined,
  };
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "orders", params],
    queryFn: () => adminService.listOrders(params),
    placeholderData: (p) => p,
  });

  const filter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const pickTab = (value) => {
    setStatus(value);
    setPage(1);
  };

  const exportPage = () => {
    downloadCsv(
      "orders.csv",
      [
        "Order",
        "Date",
        "Customer",
        "Username",
        "Items",
        "Total",
        "Payment status",
        "Payment method",
        "Order status",
      ],
      data.items.map((o) => [
        o.orderNumber,
        formatDate(o.createdAt, true),
        o.customer.name,
        o.customer.username,
        o.totalItems,
        o.totalAmount,
        o.paymentStatus,
        o.paymentMethod || "",
        o.status,
      ]),
    );
  };

  return (
    <>
      <PageHeader title="Orders">
        <ExportButton
          onClick={exportPage}
          disabled={!data || data.items.length === 0}
        />
      </PageHeader>

      <div className="admin-tabs" role="tablist" aria-label="Order status">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={status === tab.value}
            className={`admin-tab ${status === tab.value ? "active" : ""}`}
            onClick={() => pickTab(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="admin-filters two">
        <Form.Control
          placeholder="Search order, name, email or phone"
          value={search}
          onChange={filter(setSearch)}
          aria-label="Search orders"
        />
        <Form.Select
          value={paymentStatus}
          onChange={filter(setPaymentStatus)}
          aria-label="Payment status"
        >
          <option value="">All payments</option>
          {["paid", "pending", "failed", "cancelled"].map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </Form.Select>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : (
        <div className="admin-card p-0">
          {data.items.length === 0 ? (
            <EmptyState icon="cart" title="No orders found" />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table-stack admin-orders-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((o, i) => (
                    <tr key={o.orderId} style={{ "--i": i }}>
                      <td className="cell-main">
                        <div>
                          <Link to={`/admin/orders/${o.orderId}`}>
                            <strong>{o.orderNumber}</strong>
                          </Link>
                          <small>{formatDate(o.createdAt, true)}</small>
                        </div>
                      </td>
                      <td data-label="Customer">
                        <div>
                          {o.customer.name}
                          <small>@{o.customer.username}</small>
                        </div>
                      </td>
                      <td data-label="Items">{o.totalItems}</td>
                      <td data-label="Total">
                        <strong>{formatNPR(o.totalAmount)}</strong>
                      </td>
                      <td data-label="Payment">
                        <div>
                          <StatusBadge status={o.paymentStatus} />
                          {o.paymentMethod && (
                            <small>
                              {METHOD_LABELS[o.paymentMethod] ||
                                o.paymentMethod}
                            </small>
                          )}
                        </div>
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="text-end cell-actions">
                        <Link
                          to={`/admin/orders/${o.orderId}`}
                          className="btn btn-sm btn-outline-primary"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {data && (
        <div className="mt-3">
          <Pager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
          />
        </div>
      )}
    </>
  );
}
