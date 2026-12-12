"use client";

import { ArrowLeft, ArrowRight, Check, Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorState, LoadingState } from "@/components/catalog-state";
import { useCart } from "@/context/cart-context";
import { getProduct } from "@/lib/api";
import { formatPrice } from "@/lib/money";
import type { Product } from "@/lib/types";

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { addItem } = useCart();
  const [result, setResult] = useState<{
    slug: string;
    product: Product | null;
    error: string | null;
    loading: boolean;
  }>({ slug: "", product: null, error: null, loading: true });
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    getProduct(slug)
      .then((product) => {
        if (active) setResult({ slug, product, error: null, loading: false });
      })
      .catch((reason: unknown) => {
        if (active) {
          setResult({
            slug,
            product: null,
            error: reason instanceof Error ? reason.message : "This item is unavailable.",
            loading: false,
          });
        }
      });
    return () => { active = false; };
  }, [slug]);

  const loading = result.slug !== slug || result.loading;
  const product = result.slug === slug ? result.product : null;
  const error = result.slug === slug ? result.error : null;

  if (loading) return <main className="product-page page-frame"><LoadingState label="Opening the product" /></main>;
  if (error || !product) {
    return <main className="product-page page-frame"><ErrorState message={error ?? "We couldn't find that product."} /></main>;
  }

  const soldOut = product.stockQuantity < 1;

  return (
    <main className="product-page page-frame">
      <Link className="back-link" href="/shop"><ArrowLeft size={16} /> Back to the collection</Link>
      <div className="product-detail-layout">
        <div className="product-detail-image">
          <Image src={product.imageUrl} alt={product.name} fill priority sizes="(max-width: 800px) 100vw, 58vw" />
          <span className="detail-image-note"><span /> A closer look at {product.name.toLowerCase()}</span>
        </div>
        <section className="product-detail-copy" aria-labelledby="product-title">
          <p className="product-detail-category">{product.category} / {product.color}</p>
          <h1 id="product-title">{product.name}</h1>
          <div className="detail-price-line">
            <span className="detail-price">{formatPrice(product.priceInPaise)}</span>
            {product.compareAtPriceInPaise && <span className="product-card-compare">{formatPrice(product.compareAtPriceInPaise)}</span>}
            <span className="tax-note">Inclusive of all taxes</span>
          </div>
          <p className="product-detail-description">{product.description}</p>
          <div className="product-specs">
            <div><span>Material</span><strong>{product.material}</strong></div>
            <div><span>Colour</span><strong>{product.color}</strong></div>
            <div><span>Made for</span><strong>Everyday carry</strong></div>
          </div>
          <div className="purchase-row">
            <div className="quantity-control" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={15} /></button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" aria-label="Increase quantity" disabled={quantity >= product.stockQuantity} onClick={() => setQuantity((value) => Math.min(product.stockQuantity, value + 1))}><Plus size={15} /></button>
            </div>
            <button className="button button-primary add-to-bag-button" type="button" disabled={soldOut} onClick={() => addItem(product, quantity)}>
              {soldOut ? "Currently sold out" : <>Add to bag <ArrowRight size={17} /></>}
            </button>
          </div>
          <div className="stock-note"><span className={soldOut ? "stock-dot unavailable" : "stock-dot"} />{soldOut ? "Out of stock" : "In stock and ready to go"}</div>
          <div className="product-promises">
            <div><Truck size={17} /><span>Free delivery over ₹2,500</span></div>
            <div><ShieldCheck size={17} /><span>Secure checkout with Razorpay</span></div>
            <div><Check size={17} /><span>Easy 7-day returns</span></div>
          </div>
          <Link className="product-detail-shop-link" href="/shop">Keep looking <ArrowRight size={15} /></Link>
        </section>
      </div>
    </main>
  );
}
