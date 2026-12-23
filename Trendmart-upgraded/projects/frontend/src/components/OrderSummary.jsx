import { formatNPR, imageUrl } from "../utils/utils";

export const OrderSummary = ({ items, summary }) => {
  return (
    <aside className="checkout-summary" aria-label="Order summary">
      <h2>Order summary</h2>

      {items.length > 0 ? (
        items.map((item) => (
          <div
            key={`${item.productId}-${item.size}-${item.color}`}
            className="checkout-item"
          >
            <div className="checkout-item-image-wrapper">
              {item.product.images[0] && (
                <img
                  src={imageUrl(item.product.images[0])}
                  alt={item.product.title}
                  className="checkout-item-image"
                  loading="lazy"
                />
              )}
            </div>

            <div className="checkout-item-details">
              <h5 className="checkout-item-title">{item.product.title}</h5>
              <p className="checkout-item-price">
                {formatNPR(item.product.price)}
              </p>
              <p className="checkout-item-size">
                Size: {item.size} · Color: {item.color}
              </p>
              <div className="checkout-item-quantity">
                <span className="quantity-number">Qty {item.quantity}</span>
                <span className="quantity-number">
                  {" "}
                  · {formatNPR(item.product.price * item.quantity)}
                </span>
              </div>
              {!item.available && (
                <p className="cart-item-warning" role="alert">
                  {item.stock === 0
                    ? "Out of stock"
                    : `Only ${item.stock} left`}
                </p>
              )}
            </div>
          </div>
        ))
      ) : (
        <p className="checkout-empty">Your basket is empty.</p>
      )}

      <div className="checkout-summary-header">
        <p>
          Subtotal · {summary.itemCount}{" "}
          {summary.itemCount === 1 ? "item" : "items"}
        </p>
        <p className="checkout-item-total-price">
          {formatNPR(summary.subtotal)}
        </p>
      </div>
      <div className="checkout-summary-header">
        <p>Shipping</p>
        <p className="checkout-item-total-price">
          {summary.shippingFee > 0 ? formatNPR(summary.shippingFee) : "Free"}
        </p>
      </div>
      <div className="checkout-summary-total">
        <p>Total</p>
        <p className="checkout-item-total-price">{formatNPR(summary.total)}</p>
      </div>
    </aside>
  );
};
