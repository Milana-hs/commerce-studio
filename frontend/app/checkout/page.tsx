"use client";

import { ArrowLeft, ArrowRight, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createOrder, verifyPayment } from "@/lib/api";
import { useCart } from "@/context/cart-context";
import { formatPrice, getShippingCost } from "@/lib/money";
import { ApiError } from "@/lib/types";

type CheckoutValues = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
};

type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (result: RazorpayResult) => void | Promise<void>;
  modal: { ondismiss: () => void };
};

type RazorpayWidget = { open: () => void };

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayWidget;
  }
}

const initialValues: CheckoutValues = {
  name: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
};

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("#razorpay-checkout-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Razorpay Checkout could not be loaded.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = "razorpay-checkout-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Razorpay Checkout could not be loaded. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, itemCount, subtotalInPaise, clearCart } = useCart();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const shippingInPaise = getShippingCost(subtotalInPaise);

  async function handlePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      await loadRazorpay();
      const order = await createOrder({
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        customer: { name: values.name, email: values.email, phone: values.phone },
        shippingAddress: {
          line1: values.line1,
          line2: values.line2,
          city: values.city,
          state: values.state,
          postalCode: values.postalCode,
          country: "India",
        },
      });

      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error("Razorpay Checkout did not start. Please try again.");

      const checkout = new Razorpay({
        key: order.keyId,
        amount: order.amountInPaise,
        currency: order.currency,
        name: "Rove Supply",
        description: "Useful things for the road ahead",
        order_id: order.razorpayOrderId,
        prefill: { name: values.name, email: values.email, contact: values.phone },
        theme: { color: "#18251f" },
        handler: async (payment) => {
          setVerifying(true);
          setError(null);
          try {
            await verifyPayment({
              orderNumber: order.orderNumber,
              razorpayOrderId: payment.razorpay_order_id,
              razorpayPaymentId: payment.razorpay_payment_id,
              razorpaySignature: payment.razorpay_signature,
            });
            clearCart();
            router.push(`/orders/${encodeURIComponent(order.orderNumber)}`);
          } catch (reason) {
            const message = reason instanceof ApiError ? reason.message : "We couldn't verify the payment yet.";
            setError(`${message} Your order reference is ${order.orderNumber}. Keep it handy and check its status before paying again.`);
          } finally {
            setVerifying(false);
          }
        },
        modal: {
          ondismiss: () => setNotice(`Checkout closed. No payment was confirmed. Order ${order.orderNumber} is still available to check.`),
        },
      });

      checkout.open();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Checkout could not start.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!items.length) {
    return (
      <main className="checkout-page page-frame">
        <div className="checkout-empty">
          <p className="section-kicker">One small thing first</p>
          <h1>Your bag is empty.</h1>
          <p>Add something useful, then come back to checkout.</p>
          <Link className="button button-primary" href="/shop">Back to the collection <ArrowRight size={17} /></Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page page-frame">
      <div className="checkout-topline">
        <Link className="back-link" href="/cart"><ArrowLeft size={16} /> Back to your bag</Link>
        <span><LockKeyhole size={15} /> Secure checkout</span>
      </div>
      <div className="checkout-layout">
        <section className="checkout-form-column" aria-labelledby="checkout-title">
          <p className="section-kicker">Almost on your way</p>
          <h1 id="checkout-title">Where should we send it?</h1>
          <p className="checkout-lede">Your details stay with this order. We’ll use them for delivery updates.</p>

          <form className="checkout-form" onSubmit={handlePayment}>
            <fieldset>
              <legend><span>01</span> Contact details</legend>
              <div className="form-grid">
                <label className="field field-full"><span>Full name</span><input autoComplete="name" required maxLength={120} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="Your name" /></label>
                <label className="field"><span>Email address</span><input type="email" autoComplete="email" required maxLength={254} value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="you@example.com" /></label>
                <label className="field"><span>Mobile number</span><input type="tel" inputMode="tel" autoComplete="tel" required maxLength={16} value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} placeholder="98765 43210" /></label>
              </div>
            </fieldset>

            <fieldset>
              <legend><span>02</span> Delivery address</legend>
              <div className="form-grid">
                <label className="field field-full"><span>Address</span><input autoComplete="address-line1" required maxLength={180} value={values.line1} onChange={(event) => setValues({ ...values, line1: event.target.value })} placeholder="House, street, area" /></label>
                <label className="field field-full"><span>Apartment, landmark <small>Optional</small></span><input autoComplete="address-line2" maxLength={180} value={values.line2} onChange={(event) => setValues({ ...values, line2: event.target.value })} placeholder="Flat, building, or nearby landmark" /></label>
                <label className="field"><span>City</span><input autoComplete="address-level2" required maxLength={80} value={values.city} onChange={(event) => setValues({ ...values, city: event.target.value })} placeholder="City" /></label>
                <label className="field"><span>State</span><input autoComplete="address-level1" required maxLength={80} value={values.state} onChange={(event) => setValues({ ...values, state: event.target.value })} placeholder="State" /></label>
                <label className="field"><span>PIN code</span><input inputMode="numeric" autoComplete="postal-code" required minLength={6} maxLength={6} pattern="[1-9][0-9]{5}" value={values.postalCode} onChange={(event) => setValues({ ...values, postalCode: event.target.value })} placeholder="6-digit PIN" /></label>
                <label className="field"><span>Country</span><input value="India" readOnly /></label>
              </div>
            </fieldset>

            {error && <div className="form-error" role="alert"><ShieldCheck size={18} /><p>{error}</p></div>}
            {notice && <div className="form-note" role="status"><p>{notice}</p></div>}
            {verifying && <div className="payment-progress" role="status"><LoaderCircle className="spin-icon" size={18} /><span>Confirming your payment with Razorpay…</span></div>}

            <button className="button button-primary pay-button" type="submit" disabled={submitting || verifying}>
              {submitting ? <><LoaderCircle className="spin-icon" size={17} /> Opening secure checkout</> : <>Continue to payment <ArrowRight size={17} /></>}
            </button>
            <p className="checkout-terms">By continuing, you agree to our shipping and return terms. Payments are processed securely by Razorpay.</p>
          </form>
        </section>

        <aside className="checkout-summary">
          <div className="checkout-summary-heading"><h2>Your order</h2><span>{itemCount} {itemCount === 1 ? "item" : "items"}</span></div>
          <div className="checkout-summary-items">
            {items.map(({ product, quantity }) => (
              <div className="checkout-summary-item" key={product.id}>
                <div className="checkout-summary-image"><Image src={product.imageUrl} alt="" fill sizes="68px" /><span>{quantity}</span></div>
                <div className="checkout-summary-product"><strong>{product.name}</strong><span>{product.color}</span></div>
                <span className="checkout-summary-price">{formatPrice(product.priceInPaise * quantity)}</span>
              </div>
            ))}
          </div>
          <div className="summary-lines">
            <div><span>Subtotal</span><span>{formatPrice(subtotalInPaise)}</span></div>
            <div><span>Delivery</span><span>{shippingInPaise ? formatPrice(shippingInPaise) : "Free"}</span></div>
          </div>
          <div className="summary-total"><span>Total</span><strong>{formatPrice(subtotalInPaise + shippingInPaise)}</strong></div>
          <p className="summary-tax-note">Taxes included in product prices.</p>
          <div className="checkout-payment-note"><ShieldCheck size={18} /><span>Card, UPI, net banking, and wallets through Razorpay.</span></div>
          <div className="checkout-origin-note"><span className="origin-dot" /> A small independent shop, shipping from India.</div>
        </aside>
      </div>
    </main>
  );
}
