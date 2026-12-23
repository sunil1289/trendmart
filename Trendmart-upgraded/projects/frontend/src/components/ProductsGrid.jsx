import { ProductCard } from "./ProductCard";

import "../css/productsGrid.css";

export default function ProductsGrid({ products }) {
  return (
    <div className="products-grid">
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} index={i} />
      ))}
    </div>
  );
}
