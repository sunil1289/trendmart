import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import BackButton from "../components/BackButton";
import ProductsGrid from "../components/ProductsGrid";
import { Loading } from "../components/Loading";
import { productService } from "../services/productService";
import useWishlistStore from "../stores/wishlistStore";
import "../css/storefront.css";
import "../css/productsPage.css";
import "../css/wishlistPage.css";

export default function WishlistPage() {
  const ids = useWishlistStore((state) => state.ids);
  const clear = useWishlistStore((state) => state.clear);

  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["product", id],
      queryFn: () => productService.fetchProductById(id),
      staleTime: 1000 * 30,
      retry: false,
    })),
  });

  const loading = ids.length > 0 && results.some((result) => result.isLoading);
  const products = results.map((result) => result.data).filter(Boolean);

  return (
    <div className="products-container">
      <BackButton />

      <header className="products-header">
        <h1>Your wishlist</h1>
        {products.length > 0 && (
          <span className="products-count">
            {products.length} {products.length === 1 ? "item" : "items"}
          </span>
        )}
      </header>

      {loading && <Loading />}

      {!loading && products.length > 0 && (
        <>
          <ProductsGrid products={products} />
          <div className="wishlist-foot">
            <button type="button" onClick={clear}>
              Clear wishlist
            </button>
          </div>
        </>
      )}

      {!loading && products.length === 0 && (
        <div className="listing-empty">
          <h2>Nothing saved yet</h2>
          <div className="wishlist-links">
            <Link to="/">Shop</Link>
          </div>
        </div>
      )}
    </div>
  );
}
