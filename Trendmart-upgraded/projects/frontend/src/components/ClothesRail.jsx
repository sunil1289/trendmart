import { Link } from "react-router-dom";
import { imageUrl } from "../utils/utils";
import "../css/clothesRail.css";

const MIN_ITEMS = 14;

export default function ClothesRail({ products }) {
  const items = products.filter((p) => p.images?.length);
  if (!items.length) return null;

  // Repeat the products so the rail is always full
  const filled = Array.from(
    { length: Math.max(MIN_ITEMS, items.length) },
    (_, i) => items[i % items.length],
  );

  return (
    <aside className="clothes-rail" aria-label="New clothes">
      <div
        className="clothes-rail-track"
        style={{ animationDuration: `${filled.length * 3}s` }}
      >
        {/* Two copies make the loop seamless */}
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 ? "true" : undefined}>
            {filled.map((p, i) => {
              const repeat = i >= items.length;
              return (
                <li
                  key={`${p.id}-${i}`}
                  className={repeat ? "is-repeat" : undefined}
                  aria-hidden={repeat ? "true" : undefined}
                  style={{ animationDelay: `${-(i % 5) * 0.6}s` }}
                >
                  <Link
                    to={`/${p.gender}/${p.subcategorySlug}/${p.id}`}
                    tabIndex={copy === 1 || repeat ? -1 : undefined}
                  >
                    <img src={imageUrl(p.images[0])} alt={p.title} />
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </aside>
  );
}
