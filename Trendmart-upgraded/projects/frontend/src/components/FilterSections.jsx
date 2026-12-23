import { LIST_FILTERS } from "../utils/productFilters";

const isColor = (value) =>
  typeof window !== "undefined" &&
  window.CSS?.supports?.("color", String(value));

export function PriceFields({ values, options, onChange }) {
  return (
    <div className="fs-price">
      {[
        ["min", "Minimum price", options?.minPrice ?? "Min"],
        ["max", "Maximum price", options?.maxPrice ?? "Max"],
      ].map(([key, label, placeholder]) => (
        <input
          key={key}
          type="number"
          min="0"
          inputMode="numeric"
          aria-label={label}
          placeholder={placeholder}
          value={values[key]}
          onChange={(event) => onChange(key, event.target.value)}
        />
      ))}
    </div>
  );
}

export default function FilterSections({ options, values, onChange, price }) {
  const toggle = (key, value) =>
    onChange({
      [key]: values[key].includes(value)
        ? values[key].filter((item) => item !== value)
        : [...values[key], value],
    });

  return (
    <>
      <section className="fs-section">
        <h3>Price (NPR)</h3>
        {price}
      </section>

      {LIST_FILTERS.map(({ key, label }) => {
        const items = [...new Set([...(options?.[key] || []), ...values[key]])];
        if (!items.length) return null;
        return (
          <section className="fs-section" key={key}>
            <h3>{label}</h3>
            <div className="fs-chips">
              {items.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`fs-chip ${values[key].includes(item) ? "is-on" : ""} ${key === "colors" ? "is-capitalized" : ""}`}
                  aria-pressed={values[key].includes(item)}
                  onClick={() => toggle(key, item)}
                >
                  {key === "colors" && (
                    <span
                      className="fs-dot"
                      style={isColor(item) ? { background: item } : undefined}
                    />
                  )}
                  {item}
                </button>
              ))}
            </div>
          </section>
        );
      })}

      <section className="fs-section">
        <h3>More</h3>
        {[
          ["inStock", "In stock only"],
          ["isNew", "New arrivals only"],
        ].map(([key, label]) => (
          <label className="fs-check" key={key}>
            <input
              type="checkbox"
              checked={values[key]}
              onChange={(event) => onChange({ [key]: event.target.checked })}
            />
            <span>{label}</span>
          </label>
        ))}
      </section>
    </>
  );
}