import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { Container, Row, Col, Button } from "react-bootstrap";
import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { FacebookIcon, PinterestIcon } from "../assets/Icons";
import { capitalize, formatNPR, imageUrl } from "../utils/utils";
import { useProduct, useProducts, useProductStock } from "../hooks/useProducts";
import { useAuth } from "../hooks/useAuth";
import { Loading } from "../components/Loading";
import useCartStore from "../stores/cartStore";
import { useFeedback } from "../hooks/useFeedback";

import NoProductsFound from "../components/NoProductFound";
import ProductsGrid from "../components/ProductsGrid";
import "bootstrap/dist/css/bootstrap.min.css";
import "../css/productDetailsPage.css";
import "../css/storefront.css";
import "../css/productExtras.css";

const LOW_STOCK_THRESHOLD = 3;
const RECOMMENDED_COUNT = 4;

function BackButton({ fallback }) {
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(fallback);
  };

  return (
    <button
      type="button"
      className="pd-back"
      onClick={goBack}
      aria-label="Go back"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
      </svg>
      <span className="pd-back-label">Back</span>
    </button>
  );
}

function RecommendedProducts({ product }) {
  const { gender, subcategorySlug, subcategory } = product;
  const similar = useProducts({
    gender,
    subcategory: subcategorySlug,
    limit: 12,
  });
  const related = useProducts({ gender, limit: 24 });
  const latest = useProducts({ limit: 24 });

  const items = [similar, related, latest]
    .flatMap((query) => query.data || [])
    .filter(
      (item, index, all) =>
        String(item.id) !== String(product.id) &&
        all.findIndex((other) => other.id === item.id) === index,
    )
    .slice(0, RECOMMENDED_COUNT);

  const loading = similar.isLoading || related.isLoading || latest.isLoading;

  if (loading || items.length === 0) return null;

  return (
    <section className="pd-recommended" aria-labelledby="pd-recommended-title">
      <div className="pd-recommended-head">
        <h2 id="pd-recommended-title">You may also like</h2>
        <Link to={`/${gender}/${subcategorySlug}`}>View all {subcategory}</Link>
      </div>
      <ProductsGrid key={product.id} products={items} />
    </section>
  );
}

export default function ProductDetailsPage() {
  const { gender, productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const {
    data: product,
    isError: isProductError,
    isLoading: isProductLoading,
  } = useProduct(productId);
  const { data: productStock } = useProductStock(productId);

  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [adding, setAdding] = useState(false);
  const [cartMessage, setCartMessage] = useState(null);

  const addToCart = useCartStore((state) => state.addToCart);
  const { showError, showSuccess } = useFeedback();

  const inventory = useMemo(
    () => productStock?.inventory || [],
    [productStock],
  );
  const sizesForColor = useMemo(
    () => inventory.filter((item) => item.color === selectedColor),
    [inventory, selectedColor],
  );

  const selectedVariant = sizesForColor.find(
    (item) => item.size === selectedSize,
  );
  const availableStock = selectedVariant?.stock ?? 0;

  const unitPrice = Number(selectedVariant?.price ?? product?.price ?? 0);
  const totalPrice = unitPrice * quantity;

  useEffect(() => {
    setSelectedImageIndex(0);
    setQuantity(1);
    setCartMessage(null);
  }, [productId]);

  useEffect(() => {
    const colors = product?.colors || [];
    if (colors.length > 0 && !colors.includes(selectedColor)) {
      setSelectedColor(colors[0]);
    }
  }, [product, selectedColor]);

  useEffect(() => {
    const stillValid = sizesForColor.some(
      (item) => item.size === selectedSize && item.stock > 0,
    );
    if (!stillValid) {
      setSelectedSize(sizesForColor.find((item) => item.stock > 0)?.size || "");
    }
  }, [sizesForColor, selectedSize]);

  useEffect(() => {
    if (availableStock > 0 && quantity > availableStock)
      setQuantity(availableStock);
  }, [availableStock, quantity]);

  useEffect(() => {
    if (!cartMessage) return;
    const timer = setTimeout(() => setCartMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [cartMessage]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setAdding(true);
    setCartMessage(null);
    try {
      await addToCart({
        productId,
        size: selectedSize,
        color: selectedColor,
        quantity,
      });
      setCartMessage({
        type: "success",
        text: `Added ${quantity} × ${product.title} (${capitalize(selectedColor)}, ${selectedSize}) to your basket`,
      });
    } catch (error) {
      setCartMessage({
        type: "error",
        text: error?.message || "Could not add this item. Please try again.",
      });
    } finally {
      setAdding(false);
    }
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        showSuccess("Link copied");
      }
    } catch (error) {
      if (error?.name !== "AbortError")
        showError("Could not share this product");
    }
  };

  if (isProductLoading) return <Loading />;
  if (isProductError || !product) return <NoProductsFound />;

  const {
    title,
    colors = [],
    images = [],
    description,
    material,
    brand,
    subcategory,
    subcategorySlug,
  } = product;

  const noneInStock = !sizesForColor.some((item) => item.stock > 0);
  const stockState = noneInStock
    ? "out"
    : availableStock <= LOW_STOCK_THRESHOLD
      ? "low"
      : "ok";
  const stockMessage = {
    out: "Out of stock",
    low: `Only ${availableStock} left in this size`,
    ok: `In stock (${availableStock} available)`,
  }[stockState];

  const pageUrl = encodeURIComponent(window.location.href);
  const shareLinks = [
    {
      label: "Pinterest",
      Icon: PinterestIcon,
      href: `https://pinterest.com/pin/create/button/?url=${pageUrl}&media=${encodeURIComponent(
        images[0] ? imageUrl(images[0]) : "",
      )}&description=${encodeURIComponent(title)}`,
    },
    {
      label: "Facebook",
      Icon: FacebookIcon,
      href: `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`,
    },
  ];

  const addButtonLabel = noneInStock
    ? "SOLD OUT"
    : adding
      ? "ADDING..."
      : "ADD TO BASKET";

  return (
    <Container fluid className="product-details-container">
      <Row className="product-details-row g-4 g-lg-5">
        <Col xs={12} md={7} lg={6} className="product-images-column">
          <div className="pd-stage">
            <BackButton fallback={`/${gender}/${subcategorySlug}`} />
            <div className="product-images-wrapper">
              <div className="product-main-image">
                {images.length > 0 ? (
                  <img
                    src={imageUrl(images[selectedImageIndex] ?? images[0])}
                    alt={title}
                  />
                ) : (
                  <div className="img-placeholder">{title}</div>
                )}
              </div>

              {images.length > 1 && (
                <div className="product-thumbnails" role="list">
                  {images.map((image, index) => (
                    <button
                      type="button"
                      key={image}
                      role="listitem"
                      className={`thumbnail-button ${index === selectedImageIndex ? "selected" : ""}`}
                      onClick={() => setSelectedImageIndex(index)}
                      aria-label={`Show image ${index + 1} of ${images.length}`}
                      aria-current={index === selectedImageIndex}
                    >
                      <img
                        className="thumbnail-image"
                        src={imageUrl(image)}
                        alt=""
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Col>

        <Col xs={12} md={5} lg={4} className="product-details-column">
          <nav className="gender-and-product-type" aria-label="Breadcrumb">
            <Link to={`/${gender}`}>{capitalize(gender)}</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/${gender}/${subcategorySlug}`}>{subcategory}</Link>
          </nav>

          <h1 className="product-details-title">{title}</h1>
          <p className="product-details-price">{formatNPR(unitPrice)}</p>

          {(brand || material) && (
            <p className="product-meta">
              {[brand, material].filter(Boolean).join(" · ")}
            </p>
          )}
          {description && <p className="product-description">{description}</p>}

          <div className="product-option">
            <p className="product-option-label">
              Color: <strong>{capitalize(selectedColor)}</strong>
            </p>
            <div
              className="product-colors"
              role="radiogroup"
              aria-label="Color"
            >
              {colors.map((color) => (
                <button
                  type="button"
                  key={color}
                  role="radio"
                  aria-checked={color === selectedColor}
                  aria-label={capitalize(color)}
                  title={capitalize(color)}
                  className={`color-circle ${color === selectedColor ? "selected" : ""}`}
                  style={{ backgroundColor: color }}
                  onClick={() => setSelectedColor(color)}
                />
              ))}
            </div>
          </div>

          <div className="product-option">
            <p className="product-option-label">
              Size
              {selectedSize && (
                <>
                  : <strong>{selectedSize}</strong>
                </>
              )}
            </p>
            <div className="size-options" role="radiogroup" aria-label="Size">
              {sizesForColor.map((item) => (
                <button
                  type="button"
                  key={item.size}
                  role="radio"
                  aria-checked={item.size === selectedSize}
                  disabled={item.stock === 0}
                  className={`size-option ${item.size === selectedSize ? "selected" : ""}`}
                  onClick={() => setSelectedSize(item.size)}
                >
                  {item.size}
                </button>
              ))}
            </div>
          </div>

          <p className={`stock-info stock-${stockState}`} aria-live="polite">
            {stockMessage}
          </p>

          <div className="product-option">
            <p className="product-option-label" id="quantity-label">
              Quantity
            </p>
            <div
              className="quantity"
              role="group"
              aria-labelledby="quantity-label"
            >
              <button
                type="button"
                className="quantity-btn"
                onClick={() => setQuantity((prev) => Math.max(prev - 1, 1))}
                disabled={quantity <= 1 || noneInStock}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="quantity-value" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                className="quantity-btn"
                onClick={() =>
                  setQuantity((prev) => Math.min(prev + 1, availableStock))
                }
                disabled={quantity >= availableStock || noneInStock}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div className="buy-bar">
            <div className="buy-bar-total" aria-live="polite">
              <span className="buy-bar-total-label">
                Total
                {quantity > 1 && ` (${quantity} × ${formatNPR(unitPrice)})`}
              </span>
              <strong className="buy-bar-total-value">
                {formatNPR(totalPrice)}
              </strong>
            </div>
            <Button
              className="add-to-basket"
              size="lg"
              disabled={noneInStock || !selectedSize || adding}
              onClick={handleAddToCart}
            >
              {addButtonLabel}
            </Button>
          </div>

          <div className="product-share-and-contact">
            <div className="product-details-social">
              <span>Share</span>
              {shareLinks.map(({ label, Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Share on ${label}`}
                >
                  <Icon width={20} height={20} />
                </a>
              ))}
              <button
                type="button"
                className="copy-link-btn"
                onClick={handleCopyLink}
              >
                Copy link
              </button>
            </div>
            <Link to="/contact-us" className="product-contact-link">
              Contact Us
            </Link>
          </div>
        </Col>
      </Row>

      <RecommendedProducts product={product} />

      {createPortal(
        <div className="cart-toast-region" role="status" aria-live="polite">
          {cartMessage && (
            <div className={`cart-toast cart-toast-${cartMessage.type}`}>
              <span className="cart-toast-icon" aria-hidden="true">
                {cartMessage.type === "success" ? "✓" : "!"}
              </span>
              <p className="cart-toast-text">{cartMessage.text}</p>
              <button
                type="button"
                className="cart-toast-close"
                onClick={() => setCartMessage(null)}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          )}
        </div>,
        document.body,
      )}
    </Container>
  );
}
