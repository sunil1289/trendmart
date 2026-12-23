import { useCallback, useEffect, useState } from "react";
import FilterDrawer from "./FilterDrawer";
import {
  CLEARED_FILTERS,
  LIST_FILTERS,
  SORT_OPTIONS,
  countActive,
} from "../utils/productFilters";
import "../css/listingToolbar.css";

export default function ListingToolbar({
  filters,
  options,
  onChange,
  placeholder = "Search products",
}) {
  const [term, setTerm] = useState(filters.q);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeCount = countActive(filters);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    setTerm(filters.q);
  }, [filters.q]);

  useEffect(() => {
    if (term.trim() === filters.q) return undefined;
    const timer = setTimeout(() => onChange({ q: term.trim() }), 350);
    return () => clearTimeout(timer);
  }, [term, filters.q, onChange]);

  const submit = (event) => {
    event.preventDefault();
    onChange({ q: term.trim() });
  };

  const chips = [];
  if (filters.min !== "" || filters.max !== "") {
    chips.push({
      key: "price",
      label: `NPR ${filters.min || 0}${filters.max ? ` - ${filters.max}` : "+"}`,
      patch: { min: "", max: "" },
    });
  }
  LIST_FILTERS.forEach(({ key, label }) =>
    filters[key].forEach((value) =>
      chips.push({
        key: `${key}-${value}`,
        label: key === "sizes" ? `${label} ${value}` : value,
        capitalize: key === "colors",
        patch: { [key]: filters[key].filter((item) => item !== value) },
      }),
    ),
  );
  if (filters.inStock) {
    chips.push({
      key: "stock",
      label: "In stock only",
      patch: { inStock: false },
    });
  }

  if (filters.isNew) {
    chips.push({
      key: "new",
      label: "New arrivals only",
      patch: { isNew: false },
    });
  }

  return (
    <div className="lt">
      <div className="lt-row">
        <form className="lt-search" onSubmit={submit} role="search">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m21 21-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />
          </svg>
          <input
            type="search"
            value={term}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(event) => setTerm(event.target.value)}
          />
        </form>

        <button
          type="button"
          className={`lt-filter ${activeCount ? "has-active" : ""}`}
          onClick={() => setDrawerOpen(true)}
          aria-haspopup="dialog"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 6h18M6 12h12M10 18h4" />
          </svg>
          Filter
          {activeCount > 0 && <span className="lt-badge">{activeCount}</span>}
        </button>

        <label className="lt-sort">
          <span>Sort by</span>
          <select
            value={filters.sort}
            onChange={(event) => onChange({ sort: event.target.value })}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {chips.length > 0 && (
        <div className="lt-active" aria-label="Active filters">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className={`lt-tag ${chip.capitalize ? "is-capitalized" : ""}`}
              onClick={() => onChange(chip.patch)}
              aria-label={`Remove filter ${chip.label}`}
            >
              {chip.label}
              <span aria-hidden="true">&times;</span>
            </button>
          ))}
          <button
            type="button"
            className="lt-clear"
            onClick={() => onChange(CLEARED_FILTERS)}
          >
            Clear all
          </button>
        </div>
      )}

      {drawerOpen && (
        <FilterDrawer
          options={options}
          filters={filters}
          onApply={onChange}
          onClose={closeDrawer}
        />
      )}
    </div>
  );
}