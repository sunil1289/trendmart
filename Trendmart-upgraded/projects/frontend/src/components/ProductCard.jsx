import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import useWishlistStore from "../stores/wishlistStore";
import useCartStore from "../stores/cartStore";
import { useAuth } from "../hooks/useAuth";
import { useProductStock } from "../hooks/useProducts";
import { capitalize, formatNPR, imageUrl } from "../utils/utils";

import "../css/productCard.css";

const LOW_STOCK = 5;
const MAX_SIZES = 6;

/**
 * Color + size chooser. Mounted only while open, so stock is fetched
 * on demand (not for every card on the page).
 */
function QuickAddPicker({ product, busy, error, onPick }) {
  const colors = product.colors || [];
  const { data: stock, isLoading } = useProductStock(product.id);
  const inventory = useMemo(() => stock?.inventory || [], [stock]);

  const [color, setColor] = useState(colors[0] || "");

  // Prefer the first colour that has anything in stock once stock arrives
  useEffect(() => {
    if (!inventory.length) return;
    const inStock = colors.find((c) =>
      inventory.some((i) => i.color === c && i.stock > 0),
    );
    if (inStock) setColor(inStock);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventory]);

  const sizeOptions = inventory.length
    ? inventory.filter((item) => item.color === color)
    : (product.sizes || []).map((size) => ({ size, stock: 1 }));

  return (
    <div className="pc-size-picker" role="group" aria-label="Choose options">
      {colors.length > 0 && (
        <>
          <span className="pc-size-picker-title">
            Color: <strong>{capitalize(color)}</strong>
          </span>
          <div className="pc-color-list" role="radiogroup" aria-label="Color">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={c === color}
                aria-label={capitalize(c)}
                title={capitalize(c)}
                className={`pc-color-dot${c === color ? " selected" : ""}`}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </>
      )}

      <span className="pc-size-picker-title">Select size</span>
      <div className="pc-size-picker-list">
        {isLoading ? (
          <span className="pc-size-picker-hint">Loading…</span>
        ) : sizeOptions.length === 0 ? (
          <span className="pc-size-picker-hint">Not available</span>
        ) : (
          sizeOptions.map((item) => (
            <button
              key={item.size}
              type="button"
              className="pc-size-chip"
              disabled={busy || item.stock === 0}
              onClick={() => onPick(color, item.size)}
            >
              {item.size}
            </button>
          ))
        )}
      </div>

      {error && (
        <p className="pc-add-msg" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function ProductCard({ product, useVisualEffect = true, index = 0 }) {
  const cardRef = useRef(null);
  const addRef = useRef(null);
  const resetTimer = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const productId = String(product?.id ?? "");
  const saved = useWishlistStore((state) => state.ids.includes(productId));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const addToCart = useCartStore((state) => state.addToCart);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | adding | added
  const [error, setError] = useState("");

  useEffect(() => {
    if (!useVisualEffect) return undefined;
    const card = cardRef.current;
    if (!card) return undefined;

    card.classList.add("not-appear");
    const timeout = setTimeout(() => card.classList.add("appear"), 60);
    return () => clearTimeout(timeout);
  }, [useVisualEffect]);

  // Close the picker on outside click or Escape
  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onDown = (event) => {
      if (addRef.current && !addRef.current.contains(event.target)) {
        setPickerOpen(false);
      }
    };
    const onKey = (event) => {
      if (event.key === "Escape") setPickerOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickerOpen]);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  if (!product) return null;

  const soldOut = product.inStock === false;
  const lowStock =
    !soldOut && product.totalStock > 0 && product.totalStock <= LOW_STOCK;
  const images = product.images || [];
  const hasSecondImage = images.length > 1;
  const sizes = (product.sizes || []).slice(0, MAX_SIZES);

  const handleAdd = async (color, size) => {
    if (status === "adding") return;
    clearTimeout(resetTimer.current);
    setStatus("adding");
    setError("");
    try {
      await addToCart({
        productId: String(product.id),
        size,
        color,
        quantity: 1,
      });
      setStatus("added");
      setPickerOpen(false);
      resetTimer.current = setTimeout(() => setStatus("idle"), 1800);
    } catch (err) {
      setStatus("idle");
      setError(err?.message || "Could not add to basket");
    }
  };

  const handleBasketClick = () => {
    if (soldOut) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setError("");
    setPickerOpen((open) => !open);
  };

  return (
    <article
      className={`card product-card${soldOut ? " is-sold-out" : ""}`}
      ref={cardRef}
      style={{ "--stagger": `${Math.min(index, 8) * 60}ms` }}
    >
      <Link
        to={`/${product.gender}/${product.subcategorySlug}/${product.id}`}
        className="product-card-link"
        aria-label={product.title}
      >
        <div className="product-card-media">
          {images[0] ? (
            <>
              <img
                src={imageUrl(images[0])}
                className="product-card-img product-card-img-primary"
                alt={product.title}
                loading="lazy"
              />
              {hasSecondImage && (
                <img
                  src={imageUrl(images[1])}
                  className="product-card-img product-card-img-secondary"
                  alt=""
                  loading="lazy"
                  aria-hidden="true"
                />
              )}
            </>
          ) : (
            <div className="img-placeholder">{product.title}</div>
          )}

          <div className="pc-badges">
            {soldOut && <p className="pc-badge-soldout">Sold out</p>}
            {product.new && !soldOut && <p className="pc-badge-new">New</p>}
            {lowStock && <p className="pc-badge-low">Low stock</p>}
          </div>
        </div>

        <div className="card-body">
          <p className="card-text pc-title">{product.title}</p>
          <p className="card-text product-price">{formatNPR(product.price)}</p>
          {sizes.length > 0 && (
            <p className="card-text pc-sizes">{sizes.join(" · ")}</p>
          )}
        </div>
      </Link>

      <button
        type="button"
        className={`wl-btn${saved ? " is-active" : ""}`}
        onClick={() => toggleWishlist(productId)}
        aria-pressed={saved}
        aria-label={
          saved
            ? `Remove ${product.title} from wishlist`
            : `Save ${product.title} to wishlist`
        }
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
        </svg>
      </button>

      {/* Add to basket, bottom-right corner */}
      <div className="pc-add" ref={addRef}>
        {pickerOpen && (
          <QuickAddPicker
            product={product}
            busy={status === "adding"}
            error={error}
            onPick={handleAdd}
          />
        )}

        <button
          type="button"
          className={`pc-add-btn${status === "added" ? " is-added" : ""}`}
          onClick={handleBasketClick}
          disabled={soldOut || status === "adding"}
          aria-haspopup="true"
          aria-expanded={pickerOpen}
          aria-label={
            soldOut
              ? `${product.title} is sold out`
              : status === "added"
                ? `${product.title} added to basket`
                : `Add ${product.title} to basket`
          }
        >
          {status === "added" ? (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
            </svg>
          )}
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
