

import { useEffect, useRef, useState } from "react";
import FilterSections, { PriceFields } from "./FilterSections";
import {
  CLEARED_FILTERS,
  countActive,
  orderPrices,
} from "../utils/productFilters";
import "../css/filterDrawer.css";

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export default function FilterDrawer({ options, filters, onApply, onClose }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  const [draft, setDraft] = useState(filters);
  const activeCount = countActive(draft);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector(FOCUSABLE)?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll(FOCUSABLE);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onResize = () => {
      if (window.innerWidth >= 1024) closeRef.current();
    };

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      previousFocus?.focus?.();
    };
  }, []);

  const change = (patch) => setDraft((current) => ({ ...current, ...patch }));

  const apply = () => {
    onApply({ ...draft, ...orderPrices(draft.min, draft.max) });
    onClose();
  };

  return (
    <div className="fd-root">
      <div className="fd-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className="fd-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fd-title"
      >
        <header className="fd-head">
          <h2 id="fd-title">
            Filters
            {activeCount > 0 && (
              <span className="fd-count">{activeCount}</span>
            )}
          </h2>
          <button
            type="button"
            className="fd-close"
            onClick={onClose}
            aria-label="Close filters"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="fd-body">
          <FilterSections
            options={options}
            values={draft}
            onChange={change}
            price={
              <PriceFields
                values={draft}
                options={options}
                onChange={(key, value) => change({ [key]: value })}
              />
            }
          />
        </div>

        <footer className="fd-foot">
          <button
            type="button"
            className="fd-btn fd-btn-ghost"
            onClick={() => change(CLEARED_FILTERS)}
            disabled={activeCount === 0}
          >
            Clear all
          </button>
          <button type="button" className="fd-btn fd-btn-primary" onClick={apply}>
            Show results
          </button>
        </footer>
      </aside>
    </div>
  );
}