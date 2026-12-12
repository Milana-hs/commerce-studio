import { ProductCard } from "@/components/product-card";
import type { Product } from "@/lib/types";

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) {
    return (
      <div className="empty-state">
        <p>Nothing in this part of the collection yet.</p>
        <span>Try another category or clear your search.</span>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}
    </div>
  );
}
