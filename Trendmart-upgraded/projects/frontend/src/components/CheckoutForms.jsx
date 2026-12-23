import { NEPAL_PROVINCES } from "../config";
import esewaLogo from "../assets/icons/esewa.png";
import khaltiLogo from "../assets/icons/khalti.png";
import codLogo from "../assets/icons/cod.webp";

/* Small helper: consistent section heading with step number */
const SectionHeading = ({ id, step, title, hint }) => (
  <header className="checkout-section-head">
    <span className="checkout-step" aria-hidden="true">
      {step}
    </span>
    <div>
      <h3 id={id}>{title}</h3>
      {hint && <p className="checkout-section-hint">{hint}</p>}
    </div>
  </header>
);

/* Digits only, so pasted "+977 98-..." or spaces never block checkout */
const digitsOnly = (onChange) => (e) => {
  e.target.value = e.target.value.replace(/\D/g, "");
  onChange(e);
};

export const ContactForm = ({ values, onChange }) => {
  return (
    <section className="checkout-section" aria-labelledby="contact-title">
      <SectionHeading
        id="contact-title"
        step={1}
        title="Contact"
        hint="We'll send your order confirmation here."
      />
      <div className="form-floating">
        <input
          type="email"
          className="form-control"
          id="floatingEmail"
          placeholder="Email"
          name="email"
          value={values.email}
          onChange={onChange}
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <label htmlFor="floatingEmail">Email</label>
        <div className="invalid-feedback">Enter a valid email address.</div>
      </div>
    </section>
  );
};

export const DeliveryForm = ({ values, onChange }) => {
  return (
    <section className="checkout-section" aria-labelledby="delivery-title">
      <SectionHeading
        id="delivery-title"
        step={2}
        title="Delivery"
        hint="Where should we send your order?"
      />

      <div className="form-floating">
        <input
          type="text"
          className="form-control"
          id="country"
          value="Nepal"
          readOnly
          tabIndex={-1}
          autoComplete="country-name"
        />
        <label htmlFor="country">Country</label>
      </div>

      <div className="form-floating">
        <input
          type="text"
          className="form-control"
          id="floatingFullName"
          placeholder="Full name"
          name="fullName"
          value={values.fullName}
          onChange={onChange}
          autoComplete="name"
          minLength={2}
          maxLength={100}
          required
        />
        <label htmlFor="floatingFullName">Full name</label>
        <div className="invalid-feedback">Enter your full name.</div>
      </div>

      <div className="form-floating">
        <input
          type="text"
          className="form-control"
          id="floatingInputAddress"
          placeholder="Address"
          name="address"
          value={values.address}
          onChange={onChange}
          autoComplete="street-address"
          minLength={3}
          maxLength={255}
          required
        />
        <label htmlFor="floatingInputAddress">
          Street address, ward, landmark
        </label>
        <div className="invalid-feedback">Enter your delivery address.</div>
      </div>

      <div className="form-row">
        <div className="form-floating">
          <select
            className="form-select"
            id="province"
            name="province"
            value={values.province}
            onChange={onChange}
            autoComplete="address-level1"
            required
          >
            <option value="">Select a province</option>
            {NEPAL_PROVINCES.map((province) => (
              <option key={province} value={province}>
                {province}
              </option>
            ))}
          </select>
          <label htmlFor="province">Province</label>
          <div className="invalid-feedback">Select a province.</div>
        </div>

        <div className="form-floating">
          <input
            type="text"
            className="form-control"
            id="floatingInputCity"
            placeholder="City"
            name="city"
            value={values.city}
            onChange={onChange}
            autoComplete="address-level2"
            minLength={2}
            maxLength={100}
            required
          />
          <label htmlFor="floatingInputCity">City / District</label>
          <div className="invalid-feedback">Enter your city or district.</div>
        </div>

        <div className="form-floating">
          <input
            type="text"
            inputMode="numeric"
            className="form-control"
            id="floatingInputPostalCode"
            placeholder="Postal Code"
            name="postalCode"
            value={values.postalCode}
            onChange={digitsOnly(onChange)}
            autoComplete="postal-code"
            pattern="^[0-9]{5}$"
            maxLength={5}
          />
          <label htmlFor="floatingInputPostalCode">
            Postal code (optional)
          </label>
          <div className="invalid-feedback">Postal codes have 5 digits.</div>
        </div>
      </div>

      <div className="form-floating">
        <input
          type="tel"
          className="form-control"
          id="floatingPhone"
          placeholder="Phone"
          name="phone"
          value={values.phone}
          onChange={digitsOnly(onChange)}
          autoComplete="tel-national"
          inputMode="numeric"
          pattern="^9[678][0-9]{8}$"
          maxLength={10}
          aria-describedby="phoneHelp"
          required
        />
        <label htmlFor="floatingPhone">Mobile number (98XXXXXXXX)</label>
        <div className="invalid-feedback">
          Enter a valid 10-digit Nepali mobile number.
        </div>
        <small id="phoneHelp" className="field-help">
          The courier will call this number before delivery.
        </small>
      </div>

      <div className="form-floating">
        <textarea
          className="form-control"
          id="floatingNotes"
          placeholder="Notes"
          name="notes"
          value={values.notes}
          onChange={onChange}
          maxLength={500}
          style={{ height: "96px" }}
        />
        <label htmlFor="floatingNotes">Delivery notes (optional)</label>
        <small className="field-help text-end">
          {(values.notes || "").length}/500
        </small>
      </div>
    </section>
  );
};

const CardIcon = () => (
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
    <rect x="2.5" y="5" width="19" height="14" rx="2" />
    <path d="M2.5 10h19M6 15h4" />
  </svg>
);

const METHODS = [
  {
    id: "esewa",
    name: "eSewa",
    logo: esewaLogo,
    hint: "Pay with your eSewa wallet",
    online: true,
  },
  {
    id: "khalti",
    name: "Khalti",
    logo: khaltiLogo,
    hint: "Pay with your Khalti wallet or e-banking",
    online: true,
  },
  {
    id: "card",
    name: "Debit / credit card",
    icon: <CardIcon />,
    hint: "Visa, Mastercard and other cards",
    online: true,
  },
  {
    id: "cod",
    name: "Cash on delivery",
    logo: codLogo,
    hint: "Pay in cash when your order arrives",
    online: false,
  },
];

const LockIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

/** Radio list: online methods follow what the server reports as configured, cash on delivery is always available. */
export const PaymentMethodForm = ({ methods, value, onChange }) => {
  const selectedMethod = METHODS.find((method) => method.id === value);

  return (
    <section
      className="checkout-section payment-section"
      aria-labelledby="payment-title"
    >
      <SectionHeading
        id="payment-title"
        step={3}
        title="Payment method"
        hint="All payments are in Nepalese Rupees (NPR)."
      />

      <div role="radiogroup" aria-label="Payment method">
        {METHODS.map((method) => {
          const enabled = method.online ? !!methods?.[method.id] : true;
          const selected = value === method.id;
          let hint = method.hint;
          if (method.online && !methods) hint = "Checking availability...";
          else if (!enabled) hint = "Not available right now";

          return (
            <label
              key={method.id}
              className={`payment-option ${selected ? "selected" : ""} ${
                enabled ? "" : "disabled"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={method.id}
                checked={selected}
                disabled={!enabled}
                onChange={() => onChange(method.id)}
              />
              {method.logo ? (
                <img
                  src={method.logo}
                  alt=""
                  aria-hidden="true"
                  className="payment-option-logo"
                  width={72}
                  height={44}
                  loading="lazy"
                />
              ) : (
                <span className="payment-option-logo payment-option-icon">
                  {method.icon}
                </span>
              )}
              <span className="payment-option-text">
                <strong>{method.name}</strong>
                <small>{hint}</small>
                {enabled && method.online && methods?.sandbox?.[method.id] && (
                  <small className="sandbox-note">
                    Test mode: no real money is charged
                  </small>
                )}
              </span>
            </label>
          );
        })}
      </div>

      <p className="payment-note">
        <LockIcon />
        {selectedMethod?.online
          ? " You'll be redirected to the payment provider to finish securely."
          : " Please keep the exact amount ready for the courier."}
      </p>
    </section>
  );
};
