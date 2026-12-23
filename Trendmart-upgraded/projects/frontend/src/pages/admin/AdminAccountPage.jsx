import { useState } from "react";
import { Button, Form } from "react-bootstrap";
import { adminService } from "../../services/adminService";
import { PageHeader, Icon } from "../../components/admin/common";
import { useFeedback } from "../../hooks/useFeedback";
import { apiErrorMessage } from "../../utils/utils";

export default function AdminAccountPage() {
  const { showError, showSuccess } = useFeedback();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirm: "",
  });
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState(false);

  const rules = [
    { label: "At least 8 characters", ok: form.newPassword.length >= 8 },
    { label: "Contains letters", ok: /[A-Za-z]/.test(form.newPassword) },
    { label: "Contains numbers", ok: /\d/.test(form.newPassword) },
    {
      label: "Longer than 12 characters or has a symbol",
      ok: form.newPassword.length > 12 || /[^A-Za-z0-9]/.test(form.newPassword),
    },
  ];
  const score = form.newPassword ? rules.filter((r) => r.ok).length : 0;
  const mismatch = form.confirm.length > 0 && form.newPassword !== form.confirm;

  const submit = async (event) => {
    event.preventDefault();
    if (form.newPassword !== form.confirm) {
      showError("The new passwords do not match");
      return;
    }
    setSaving(true);
    try {
      await adminService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      showSuccess("Password changed");
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (error) {
      showError(apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const set = (name) => (e) =>
    setForm((p) => ({ ...p, [name]: e.target.value }));
  const type = visible ? "text" : "password";

  return (
    <>
      <PageHeader
        title="My account"
        subtitle="Keep your administrator access secure"
      />

      <div className="admin-grid-main">
        <Form onSubmit={submit} className="admin-card">
          <h2>Change password</h2>
          <p className="admin-hint">
            The default password is <code>admin123</code>. Change it before
            going live.
          </p>

          <Form.Group className="mb-3">
            <Form.Label>Current password</Form.Label>
            <div className="admin-input-group">
              <Form.Control
                type={type}
                value={form.currentPassword}
                onChange={set("currentPassword")}
                autoComplete="current-password"
                required
              />
              <button type="button" onClick={() => setVisible((v) => !v)}>
                {visible ? "Hide" : "Show"}
              </button>
            </div>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>New password</Form.Label>
            <div className="admin-input-group">
              <Form.Control
                type={type}
                minLength={8}
                value={form.newPassword}
                onChange={set("newPassword")}
                autoComplete="new-password"
                required
              />
              <button type="button" onClick={() => setVisible((v) => !v)}>
                {visible ? "Hide" : "Show"}
              </button>
            </div>
            <div className={`admin-meter s${score}`} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Repeat new password</Form.Label>
            <Form.Control
              type={type}
              value={form.confirm}
              onChange={set("confirm")}
              autoComplete="new-password"
              isInvalid={mismatch}
              required
            />
            {mismatch && (
              <small className="text-danger">
                The passwords do not match yet.
              </small>
            )}
          </Form.Group>

          <Button type="submit" variant="dark" disabled={saving || mismatch}>
            {saving ? "Saving..." : "Change password"}
          </Button>
        </Form>

        <section className="admin-card">
          <h2>Password checklist</h2>
          <ul className="admin-checklist">
            {rules.map((rule) => (
              <li key={rule.label} className={rule.ok ? "ok" : ""}>
                <span className="dot">
                  <Icon name="check" size={11} />
                </span>
                {rule.label}
              </li>
            ))}
          </ul>
          <p className="admin-hint mt-3 mb-0">
            Use a password you do not use anywhere else. After changing it, you
            stay signed in on this device.
          </p>
        </section>
      </div>
    </>
  );
}
