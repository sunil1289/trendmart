import { useState } from "react";
import { Link } from "react-router-dom";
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
import "../../css/adminPeople.css";

const TABS = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const params = {
    page,
    pageSize: 20,
    search: debounced || undefined,
    status: status || undefined,
    method: method || undefined,
  };
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "payments", params],
    queryFn: () => adminService.listPayments(params),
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
      "payments.csv",
      [
        "Date",
        "Order",
        "Customer",
        "Method",
        "Amount",
        "Status",
        "Gateway reference",
        "Transaction UUID",
      ],
      data.items.map((p) => [
        formatDate(p.createdAt, true),
        p.orderNumber,
        p.customer.username,
        p.method,
        p.amount,
        p.status,
        p.gatewayTransactionId || "",
        p.transactionUuid || "",
      ]),
    );
  };

  return (
    <>
      <PageHeader title="Payments">
        <ExportButton
          onClick={exportPage}
          disabled={!data || data.items.length === 0}
        />
      </PageHeader>

      <div className="admin-tabs" role="tablist" aria-label="Payment status">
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
          placeholder="Search order, transaction or customer"
          value={search}
          onChange={filter(setSearch)}
          aria-label="Search payments"
        />
        <Form.Select
          value={method}
          onChange={filter(setMethod)}
          aria-label="Payment method"
        >
          <option value="">All methods</option>
          <option value="esewa">eSewa</option>
          <option value="khalti">Khalti</option>
        </Form.Select>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : (
        <div className="admin-card p-0">
          {data.items.length === 0 ? (
            <EmptyState icon="card" title="No payments found" />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table-stack">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p, i) => (
                    <tr key={p.id} style={{ "--i": i }}>
                      <td className="cell-main">
                        <span>{formatDate(p.createdAt, true)}</span>
                      </td>
                      <td data-label="Order">
                        <Link to={`/admin/orders/${p.orderId}`}>
                          <strong>{p.orderNumber}</strong>
                        </Link>
                      </td>
                      <td data-label="Customer">@{p.customer.username}</td>
                      <td data-label="Method">
                        {p.method === "esewa" ? "eSewa" : "Khalti"}
                      </td>
                      <td data-label="Amount">
                        <strong>{formatNPR(p.amount)}</strong>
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
                      <td data-label="Reference">
                        <div className="admin-ref">
                          <span title={p.gatewayTransactionId || ""}>
                            {p.gatewayTransactionId || "—"}
                          </span>
                          <small title={p.transactionUuid || ""}>
                            {p.transactionUuid}
                          </small>
                        </div>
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
