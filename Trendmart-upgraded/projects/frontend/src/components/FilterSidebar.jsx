import { useEffect, useState } from "react";
import FilterSections, { PriceFields } from "./FilterSections";
import {
  CLEARED_FILTERS,
  countActive,
  orderPrices,
} from "../utils/productFilters";

export default function FilterSidebar({ options, filters, onChange }) {
  const [price, setPrice] = useState({ min: filters.min, max: filters.max });

  useEffect(() => {
    setPrice({ min: filters.min, max: filters.max });
  }, [filters.min, filters.max]);

  const submit = (event) => {
    event.preventDefault();
    onChange(orderPrices(price.min, price.max));
  };

  return (
    <aside className="fs-sidebar" aria-label="Filters">
      <div className="fs-sidebar-head">
        <h2>Filters</h2>
        {countActive(filters) > 0 && (
          <button type="button" onClick={() => onChange(CLEARED_FILTERS)}>
            Clear all
          </button>
        )}
      </div>
      <FilterSections
        options={options}
        values={filters}
        onChange={onChange}
        price={
          <form onSubmit={submit}>
            <PriceFields
              values={price}
              options={options}
              onChange={(key, value) =>
                setPrice((current) => ({ ...current, [key]: value }))
              }
            />
            <button type="submit" className="fs-apply">
              Apply price
            </button>
          </form>
        }
      />
    </aside>
  );
}