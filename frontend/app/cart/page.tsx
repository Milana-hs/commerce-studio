"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import { formatPrice, getShippingCost } from "@/lib/money";

export default function CartPage() {
  const { items, itemCount, subtotalInPaise, setQuantity, removeItem } = useCart();
  const shippingInPaise = getShippingCost(subtotalInPaise);
  const amountToFreeShipping = Math.max(0, 250_000 - subtotalInPaise);

  if (items.length === 0) {
    return (
      <main className="cart-page page-frame">
        <div className="empty-cart">
          <span className="empty-cart-icon"><ShoppingBag size={25} /></span>
          <p className="section-kicker">Nothing packed yet</p>
          <h1>Your bag is taking a breather.</h1>
          <p>Find a few useful things for the road. Your bag will keep them here.</p>
          <Link className="button button-primary" href="/shop">Explore the collection <ArrowRight size={17} /></Link>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page page-frame">
      <div className="cart-heading-row">
        <div><p className="section-kicker">Before the next stop</p><h1>Your bag <span>({itemCount})</span></h1></div>
        <Link className="section-link" href="/shop">Keep browsing <ArrowRight size={16} /></Link>
      </div>
      <div className="cart-layout">
        <div className="cart-items-list">
          {items.map(({ product, quantity }) => (
            <article className="cart-item" key={product.id}>
              <Link className="cart-item-image" href={`/products/${product.slug}`}>
                <Image src={product.imageUrl} alt={product.name} fill sizes="150px" />
              </Link>
              <div className="cart-item-copy">
                <p className="product-card-category">{product.category} · {product.color}</p>
                <Link href={`/products/${product.slug}`} className="cart-item-name">{product.name}</Link>
                <span className="cart-item-material">{product.material}</span>
                <div className="cart-item-controls">
                  <div className="quantity-control compact" aria-label={`Quantity for ${product.name}`}>
                    <button type="button" aria-label={`Remove one ${product.name}`} disabled={quantity <= 1} onClick={() => setQuantity(product.id, quantity - 1)}><Minus size={13} /></button>
                    <span aria-live="polite">{quantity}</span>
                    <button type="button" aria-label={`Add one ${product.name}`} disabled={quantity >= product.stockQuantity} onClick={() => setQuantity(product.id, quantity + 1)}><Plus size={13} /></button>
                  </div>
                  <button className="remove-item-button" type="button" onClick={() => removeItem(product.id)}><Trash2 size={14} /> Remove</button>
                </div>
              </div>
              <strong className="cart-item-price">{formatPrice(product.priceInPaise * quantity)}</strong>
            </article>
          ))}
        </div>

        <aside className="order-summary">
          <div className="summary-heading"><h2>Order summary</h2><span>{itemCount} {itemCount === 1 ? "item" : "items"}</span></div>
          {amountToFreeShipping > 0 ? (
            <div className="shipping-progress">
              <p>Add <strong>{formatPrice(amountToFreeShipping)}</strong> more for free delivery.</p>
              <div className="progress-track"><span style={{ width: `${Math.min(100, (subtotalInPaise / 250_000) * 100)}%` }} /></div>
            </div>
          ) : <p className="free-shipping-note">You’ve unlocked free delivery.</p>}
          <div className="summary-lines">
            <div><span>Subtotal</span><span>{formatPrice(subtotalInPaise)}</span></div>
            <div><span>Delivery</span><span>{shippingInPaise === 0 ? "Free" : formatPrice(shippingInPaise)}</span></div>
          </div>
          <div className="summary-total"><span>Total</span><strong>{formatPrice(subtotalInPaise + shippingInPaise)}</strong></div>
          <p className="summary-tax-note">Taxes included. Delivery is calculated at checkout.</p>
          <Link className="button button-primary checkout-link" href="/checkout">Continue to checkout <ArrowRight size={17} /></Link>
          <div className="summary-safe"><span className="safe-lock">✓</span> Secure payment with Razorpay</div>
        </aside>
      </div>
    </main>
  );
}
