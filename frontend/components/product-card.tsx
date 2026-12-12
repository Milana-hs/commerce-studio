"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import { formatPrice } from "@/lib/money";
import type { Product } from "@/lib/types";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addItem } = useCart();
  const isUnavailable = product.stockQuantity < 1;

  return (
    <motion.article
      className="product-card"
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      data-index={index % 4}
    >
      <div className="product-card-image-wrap">
        <Link className="product-card-image" href={`/products/${product.slug}`} aria-label={`View ${product.name}`}>
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 700px) 48vw, (max-width: 1100px) 33vw, 25vw"
          />
        </Link>
        {product.isFeatured && <span className="product-badge">Rove pick</span>}
        <button
          className="quick-add-button"
          type="button"
          aria-label={isUnavailable ? `${product.name} is sold out` : `Add ${product.name} to bag`}
          disabled={isUnavailable}
          onClick={() => addItem(product)}
        >
          {isUnavailable ? <span>Sold out</span> : <><Plus size={16} /><span>Add</span></>}
        </button>
      </div>
      <div className="product-card-info">
        <div>
          <p className="product-card-category">{product.category} · {product.color}</p>
          <Link className="product-card-name" href={`/products/${product.slug}`}>{product.name}</Link>
        </div>
        <div className="product-card-price-wrap">
          <span className="product-card-price">{formatPrice(product.priceInPaise)}</span>
          {product.compareAtPriceInPaise && (
            <span className="product-card-compare">{formatPrice(product.compareAtPriceInPaise)}</span>
          )}
        </div>
      </div>
      <Link className="product-card-detail" href={`/products/${product.slug}`} aria-label={`Details for ${product.name}`}>
        <ArrowUpRight size={15} />
      </Link>
    </motion.article>
  );
}
