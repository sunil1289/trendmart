
import ProductListing from "../components/ProductListing";
import { useListingFilters } from "../hooks/useListingFilters";
import "../css/storefront.css";
import "../css/productsPage.css";

export default function SearchPage() {
  const [filters, update] = useListingFilters();

  return (
    <div className="products-container">
      <header className="products-header">
        <h1>
          {filters.q ? `Search results for "${filters.q}"` : "All products"}
        </h1>
      </header>
      <ProductListing
        optionsScope={{ search: filters.q || undefined }}
        filters={filters}
        onChange={update}
      />
    </div>
  );
}