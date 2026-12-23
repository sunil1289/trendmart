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
  initials,
  downloadCsv,
} from "../../components/admin/common";
import { formatDate, formatNPR } from "../../utils/utils";
import "../../css/adminPeople.css";

const TABS = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "disabled", label: "Disabled" },
];

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const params = {
    page,
    pageSize: 20,
    search: debounced || undefined,
    status: status || undefined,
  };
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", params],
    queryFn: () => adminService.listUsers(params),
    placeholderData: (p) => p,
  });

  const pickTab = (value) => {
    setStatus(value);
    setPage(1);
  };

  const exportPage = () => {
    downloadCsv(
      "users.csv",
      [
        "Username",
        "Full name",
        "Email",
        "Orders",
        "Total paid",
        "Joined",
        "Status",
      ],
      data.items.map((u) => [
        u.username,
        u.fullName || "",
        u.email,
        u.orderCount,
        u.totalSpent,
        formatDate(u.createdAt),
        u.isActive ? "Active" : "Disabled",
      ]),
    );
  };

  return (
    <>
      <PageHeader title="Users">
        <ExportButton
          onClick={exportPage}
          disabled={!data || data.items.length === 0}
        />
      </PageHeader>

      <div className="admin-tabs" role="tablist" aria-label="Account status">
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

      <div className="mb-3">
        <Form.Control
          placeholder="Search name, email or phone"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Search users"
        />
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : (
        <div className="admin-card p-0">
          {data.items.length === 0 ? (
            <EmptyState icon="users" title="No users found" />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table-stack">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Orders</th>
                    <th>Total paid</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((u, i) => (
                    <tr key={u.id} style={{ "--i": i }}>
                      <td className="cell-main">
                        <div className="d-flex align-items-center gap-3">
                          <span className="admin-avatar">
                            {initials(u.username)}
                          </span>
                          <div>
                            <Link to={`/admin/users/${u.id}`}>
                              <strong>@{u.username}</strong>
                            </Link>
                            {u.fullName && <small>{u.fullName}</small>}
                          </div>
                        </div>
                      </td>
                      <td data-label="Email">{u.email}</td>
                      <td data-label="Orders">{u.orderCount}</td>
                      <td data-label="Total paid">
                        <strong>{formatNPR(u.totalSpent)}</strong>
                      </td>
                      <td data-label="Joined">{formatDate(u.createdAt)}</td>
                      <td data-label="Status">
                        <span
                          className={`admin-state ${u.isActive ? "on" : "off"}`}
                        >
                          {u.isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="text-end cell-actions">
                        <Link
                          to={`/admin/users/${u.id}`}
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
