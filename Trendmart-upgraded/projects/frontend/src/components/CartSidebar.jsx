

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Offcanvas } from "react-bootstrap";
import useCartStore from "../stores/cartStore";
import { useFeedback } from "../hooks/useFeedback";
import { formatNPR, imageUrl } from "../utils/utils";
import "../css/cartsidebar.css";

export default function CartSidebar({ show, onClose }) {
  const navigate = useNavigate();
  const { showError } = useFeedback();
  const {
    items,
    summary,
    fetchCart,
    removeFromCart,
    updateCartItem,
    isLoading,
  } = useCartStore();

  useEffect(() => {
    if (show) fetchCart().catch(() => {});
  }, [show, fetchCart]);

  const itemKey = (item) => ({
    productId: item.productId,
    size: item.size,
    color: item.color,
  });

  const handleRemove = async (item) => {
    try {
      await removeFromCart({ key: itemKey(item) });
    } catch (error) {
      showError(error.message);
    }
  };

  const handleQuantity = async (item, quantity) => {
    if (quantity < 1) return;
    try {
      await updateCartItem({ key: itemKey(item), updates: { quantity } });
    } catch (error) {
      showError(error.message);
    }
  };

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  const hasUnavailable = items.some((item) => !item.available);
  const isEmpty = items.length === 0;

  return (
    <Offcanvas
      show={show}
      onHide={onClose}
      placement="end"
      className="cs-panel"
    >
      <div className="cs-head">
        <div>
          <h2 className="cs-title">Your basket</h2>
          <span className="cs-count">
            {summary.itemCount} {summary.itemCount === 1 ? "item" : "items"}
          </span>
        </div>
        <button
          type="button"
          className="cs-close"
          onClick={onClose}
          aria-label="Close basket"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {isEmpty ? (
        <div className="cs-empty">
          <div className="cs-empty-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
            </svg>
          </div>
          <h3>Your basket is empty</h3>
          <p>Looks like you haven&apos;t added anything yet.</p>
          <div className="cs-empty-actions">
            <button
              type="button"
              className="cs-btn cs-btn-primary"
              onClick={() => goTo("/women")}
            >
              Shop Women
            </button>
            <button
              type="button"
              className="cs-btn cs-btn-ghost"
              onClick={() => goTo("/men")}
            >
              Shop Men
            </button>
          </div>
        </div>
      ) : (
        <>
          <ul className={`cs-items ${isLoading ? "is-busy" : ""}`}>
            {items.map((item, index) => (
              <li
                key={`${item.productId}-${item.size}-${item.color}`}
                className={`cs-item ${!item.available ? "is-unavailable" : ""}`}
                style={{ "--i": index }}
              >
                <div className="cs-thumb">
                  {item.product.images[0] ? (
                    <img
                      src={imageUrl(item.product.images[0])}
                      alt={item.product.title}
                    />
                  ) : (
                    <span>No image</span>
                  )}
                </div>

                <div className="cs-info">
                  <div className="cs-info-top">
                    <h3 className="cs-name" title={item.product.title}>
                      {item.product.title}
                    </h3>
                    <span className="cs-price">
                      {formatNPR(item.product.price)}
                    </span>
                  </div>

                  <div className="cs-variants">
                    <span>Size {item.size}</span>
                    <span>{item.color}</span>
                  </div>

                  {!item.available && (
                    <p className="cs-warning">
                      {item.stock === 0
                        ? "Out of stock"
                        : `Only ${item.stock} left`}
                    </p>
                  )}

                  <div className="cs-actions">
                    <div className="cs-stepper">
                      <button
                        type="button"
                        onClick={() => handleQuantity(item, item.quantity - 1)}
                        disabled={item.quantity <= 1 || isLoading}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => handleQuantity(item, item.quantity + 1)}
                        disabled={isLoading}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="cs-remove"
                      onClick={() => handleRemove(item)}
                      disabled={isLoading}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="cs-foot">
            <div className="cs-row">
              <span>Subtotal</span>
              <span>{formatNPR(summary.subtotal)}</span>
            </div>
            {summary.shippingFee > 0 && (
              <div className="cs-row">
                <span>Shipping</span>
                <span>{formatNPR(summary.shippingFee)}</span>
              </div>
            )}
            <div className="cs-row cs-total">
              <span>Total</span>
              <span>{formatNPR(summary.total)}</span>
            </div>

            {hasUnavailable && (
              <p className="cs-warning cs-foot-warning">
                Remove or reduce unavailable items to continue.
              </p>
            )}

            <button
              type="button"
              className="cs-btn cs-btn-primary cs-checkout"
              onClick={() => goTo("/checkout")}
              disabled={hasUnavailable || isLoading}
            >
              {isLoading && <span className="cs-spinner" />}
              Checkout
            </button>
            <button type="button" className="cs-continue" onClick={onClose}>
              Continue shopping
            </button>
          </div>
        </>
      )}
    </Offcanvas>
  );
}
