import "../css/checkout.css";
import "../css/storefront.css";
import useCartStore from "../stores/cartStore";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFeedback } from "../hooks/useFeedback";
import { useAuth } from "../hooks/useAuth";
import BackButton from "../components/BackButton";
import {
  ContactForm,
  DeliveryForm,
  PaymentMethodForm,
} from "../components/CheckoutForms";
import { OrderSummary } from "../components/OrderSummary";
import { orderService } from "../services/orderService";
import { paymentService } from "../services/paymentService";
import { apiErrorMessage, formatNPR } from "../utils/utils";

export default function CheckoutPage() {
  const { items, summary, fetchCart } = useCartStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useFeedback();
  const [submitting, setSubmitting] = useState(false);
  const [problems, setProblems] = useState([]);
  const [values, setValues] = useState({
    email: user?.email || "",
    fullName: "",
    phone: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    notes: "",
  });
  const [method, setMethod] = useState("cod");
  const chosen = useRef(false);

  const { data: methods } = useQuery({
    queryKey: ["paymentMethods"],
    queryFn: paymentService.fetchMethods,
    staleTime: 1000 * 60,
  });

  useEffect(() => {
    fetchCart().catch(() => {});
  }, [fetchCart]);

  // Preselect an online gateway once, unless the customer already chose
  useEffect(() => {
    if (methods && !chosen.current) {
      if (methods.esewa) setMethod("esewa");
      else if (methods.khalti) setMethod("khalti");
    }
  }, [methods]);

  const chooseMethod = (id) => {
    chosen.current = true;
    setMethod(id);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setProblems([]);

    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.classList.add("was-validated");
      return;
    }
    if (items.length === 0) {
      showError("Your cart is empty");
      return;
    }
    if (!method) {
      showError("Select a payment method");
      return;
    }

    setSubmitting(true);
    let orderId = null;
    try {
      // 1) Create the order from the cart (server recalculates prices and checks stock)
      const { order } = await orderService.createOrder({
        shipping: {
          fullName: values.fullName.trim(),
          phone: values.phone.trim(),
          email: values.email.trim(),
          address: values.address.trim(),
          city: values.city.trim(),
          province: values.province,
          postalCode: values.postalCode.trim() || null,
        },
        paymentMethod: method,
        notes: values.notes.trim() || null,
      });
      orderId = order.orderId;
      useCartStore.getState().reset();
      queryClient.invalidateQueries({ queryKey: ["userOrders"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["productStock"] });

      // 2) Cash on delivery needs no payment step: go straight to the order page
      if (method === "cod") {
        showSuccess("Order placed. You will pay in cash on delivery.");
        navigate(`/orders/${orderId}`, { replace: true });
        return;
      }

      // 3) Online methods: start the payment and send the browser to the gateway
      const payment = await paymentService.initiate({ orderId, method });
      paymentService.redirectToGateway(payment);
    } catch (error) {
      const details = error.response?.data?.details;
      if (details?.length) setProblems(details);
      showError(apiErrorMessage(error, "Could not complete checkout"));
      if (orderId) {
        // The order exists but payment could not start: retry from the order page
        navigate(`/orders/${orderId}?payment=failed`, { replace: true });
        return;
      }
      fetchCart().catch(() => {});
      setSubmitting(false);
    }
  };

  return (
    <>
      <BackButton className="back-row-checkout" />

      <div className="checkout-container">
        <form
          className="checkout-form needs-validation"
          noValidate
          onSubmit={handleSubmit}
        >
          <div className="checkout-section">
            <ContactForm values={values} onChange={handleChange} />
            <DeliveryForm values={values} onChange={handleChange} />
            <PaymentMethodForm
              methods={methods}
              value={method}
              onChange={chooseMethod}
            />
            {problems.length > 0 && (
              <div className="alert alert-warning">
                <strong>Some items are no longer available:</strong>
                <ul className="mb-0">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            <button
              type="submit"
              className="checkout-button"
              disabled={submitting || items.length === 0 || !method}
            >
              {submitting
                ? "Please wait..."
                : method === "cod"
                  ? `Place order · ${formatNPR(summary.total)}`
                  : `Pay ${formatNPR(summary.total)}`}
            </button>
          </div>
        </form>
        <OrderSummary items={items} summary={summary} />
      </div>
    </>
  );
}
