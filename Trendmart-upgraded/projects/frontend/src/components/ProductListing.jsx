import { keepPreviousData } from "@tanstack/react-query";
import ProductsGrid from "./ProductsGrid";
import NoProductsFound from "./NoProductFound";
import ListingToolbar from "./ListingToolbar";
import FilterSidebar from "./FilterSidebar";
import { Loading } from "./Loading";
import { useProducts, useProductFilterOptions } from "../hooks/useProducts";
import {
  CLEARED_FILTERS,
  countActive,
  toApiFilters,
} from "../utils/productFilters";

export default function ProductListing({
  scope = {},
  optionsScope = scope,
  filters,
  onChange,
  placeholder,
}) {
  const {
    data: products,
    isLoading,
    isError,
    isPlaceholderData,
  } = useProducts(
    { ...scope, ...toApiFilters(filters) },
    { placeholderData: keepPreviousData },
  );
  const { data: options } = useProductFilterOptions(optionsScope);
  const count = products?.length ?? 0;
  const hasFilters = countActive(filters) > 0 || Boolean(filters.q);

  return (
    <div className="listing">
      <FilterSidebar options={options} filters={filters} onChange={onChange} />
      <div className="listing-main">
        <ListingToolbar
          filters={filters}
          options={options}
          onChange={onChange}
          placeholder={placeholder}
        />
        {!isLoading && !isError && (
          <p className="listing-count" aria-live="polite">
            {count} {count === 1 ? "item" : "items"}
          </p>
        )}
        {isLoading && <Loading />}
        {isError && (
          <div className="products-error" role="alert">
            Products could not be loaded. Please refresh the page.
          </div>
        )}
        {!isLoading && !isError && (
          <div
            className={`products-results ${isPlaceholderData ? "is-updating" : ""}`}
          >
            {count > 0 && <ProductsGrid products={products} />}
            {count === 0 && hasFilters && (
              <div className="listing-empty">
                <h2>No products match your filters</h2>
                <p>Try removing some filters or using a different word.</p>
                <button
                  type="button"
                  onClick={() => onChange({ ...CLEARED_FILTERS, q: "" })}
                >
                  Clear filters
                </button>
              </div>
            )}
            {count === 0 && !hasFilters && <NoProductsFound />}
          </div>
        )}
      </div>
    </div>
  );
}