import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Form } from "react-bootstrap";
import { adminService } from "../../services/adminService";
import {
  PageHeader,
  Spinner,
  EmptyState,
  initials,
} from "../../components/admin/common";
import StatusBadge from "../../components/StatusBadge";
import { useFeedback } from "../../hooks/useFeedback";
import { apiErrorMessage, formatDate, formatNPR } from "../../utils/utils";
import "../../css/adminPeople.css";

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useFeedback();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "user", id],
    queryFn: () => adminService.getUser(id),
    retry: false,
  });
  const user = data?.user;
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user)
      setForm({
        username: user.username,
        email: user.email,
        fullName: user.fullName || "",
        phone: user.phone || "",
        isActive: user.isActive,
      });
  }, [user]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await adminService.updateUser(id, {
        ...form,
        fullName: form.fullName || null,
        phone: form.phone || null,
      });
      showSuccess("User updated");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (error) {
      showError(apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !form) {
    return isError ? (
      <div className="alert alert-danger">
        User not found. <Link to="/admin/users">Back</Link>
      </div>
    ) : (
      <Spinner />
    );
  }

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  return (
    <>
      <PageHeader title={user.fullName || `@${user.username}`}>
        <Link to="/admin/users" className="btn btn-outline-secondary">
          ← Users
        </Link>
      </PageHeader>

      <section className="admin-card admin-profile">
        <div className="admin-profile-user">
          <span className="admin-avatar lg">{initials(user.username)}</span>
          <div>
            <strong>@{user.username}</strong>
            <span>{user.email}</span>
          </div>
          <span className={`admin-state ${user.isActive ? "on" : "off"}`}>
            {user.isActive ? "Active" : "Disabled"}
          </span>
        </div>
        <dl className="admin-profile-facts">
          <div>
            <dt>Orders</dt>
            <dd>{user.orderCount}</dd>
          </div>
          <div>
            <dt>Total paid</dt>
            <dd>{formatNPR(user.totalSpent)}</dd>
          </div>
          <div>
            <dt>Joined</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
          <div>
            <dt>Last login</dt>
            <dd>{user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}</dd>
          </div>
          <div>
            <dt>Sign-in</dt>
            <dd>{user.signInMethod}</dd>
          </div>
        </dl>
      </section>

      <Form onSubmit={save} className="admin-card">
        <h2>Account</h2>
        <div className="row g-3">
          <div className="col-md-6">
            <Form.Label>Username</Form.Label>
            <Form.Control
              value={form.username}
              onChange={(e) => set("username", e.target.value)}
              required
            />
          </div>
          <div className="col-md-6">
            <Form.Label>Email</Form.Label>
            <Form.Control
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              required
            />
          </div>
          <div className="col-md-6">
            <Form.Label>Full name</Form.Label>
            <Form.Control
              value={form.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <Form.Label>Phone</Form.Label>
            <Form.Control
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </div>
          <div className="col-12">
            <Form.Check
              type="switch"
              id="user-active"
              label="Account active"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
            />
          </div>
        </div>
        <Button type="submit" variant="dark" className="mt-3" disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </Form>

      <section className="admin-card">
        <h2>Orders</h2>
        {user.orders.length === 0 ? (
          <EmptyState icon="cart" title="No orders yet" />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table compact admin-table-stack">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Payment</th>
                </tr>
              </thead>
              <tbody>
                {user.orders.map((o) => (
                  <tr key={o.orderId}>
                    <td className="cell-main">
                      <Link to={`/admin/orders/${o.orderId}`}>
                        <strong>{o.orderNumber}</strong>
                      </Link>
                    </td>
                    <td data-label="Date">{formatDate(o.createdAt, true)}</td>
                    <td data-label="Total">{formatNPR(o.totalAmount)}</td>
                    <td data-label="Status">
                      <StatusBadge status={o.status} />
                    </td>
                    <td data-label="Payment">
                      <div>
                        <StatusBadge status={o.paymentStatus} />
                        <small>{o.paymentMethod}</small>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
