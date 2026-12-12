"use client";

import { ArrowRight, Check, CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ErrorState, LoadingState } from "@/components/catalog-state";
import { getOrder } from "@/lib/api";
import { formatPrice } from "@/lib/money";
import type { OrderConfirmation } from "@/lib/types";

export default function OrderPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params.orderNumber;
  const [result, setResult] = useState<{
    orderNumber: string;
    order: OrderConfirmation | null;
    error: string | null;
    loading: boolean;
  }>({ orderNumber: "", order: null, error: null, loading: true });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setResult((current) => ({ ...current, loading: true }));
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    getOrder(orderNumber)
      .then((order) => {
        if (active) setResult({ orderNumber, order, error: null, loading: false });
      })
      .catch((reason: unknown) => {
        if (active) {
          setResult({
            orderNumber,
            order: null,
            error: reason instanceof Error ? reason.message : "We couldn't find this order.",
            loading: false,
          });
        }
      });
    return () => { active = false; };
  }, [orderNumber, refreshKey]);

  const loading = result.orderNumber !== orderNumber || result.loading;
  const order = result.orderNumber === orderNumber ? result.order : null;
  const error = result.orderNumber === orderNumber ? result.error : null;

  if (loading) return <main className="order-page page-frame"><LoadingState label="Finding your order" /></main>;
  if (error || !order) return <main className="order-page page-frame"><ErrorState message={error ?? "We couldn't find this order."} onRetry={refresh} /></main>;

  const paid = order.status === "paid";
  const failed = order.status === "payment_failed";

  return (
    <main className="order-page page-frame">
      <section className={paid ? "order-confirmation is-paid" : "order-confirmation is-pending"}>
        <div className="order-status-icon">{paid ? <Check size={25} /> : failed ? <CircleAlert size={25} /> : <LoaderCircle className="spin-icon" size={24} />}</div>
        <p className="section-kicker">Order {order.orderNumber}</p>
        <h1>{paid ? "You’re all set." : failed ? "Payment didn’t go through." : "We’re checking your payment."}</h1>
        <p className="order-lede">
          {paid
            ? "Your payment is confirmed. We’ll get your Rove gear packed and moving soon."
            : failed
              ? "Your order is saved, but Razorpay didn’t confirm a payment. You can return to the shop and try again."
              : "Razorpay hasn’t confirmed this payment yet. Check again in a moment. This order stays pending until the payment is verified."}
        </p>
        {!paid && (
          <button className="button button-secondary order-refresh" type="button" onClick={refresh} disabled={loading}>
            <RefreshCw size={16} /> Check payment status
          </button>
        )}
      </section>

      <section className="order-details" aria-labelledby="order-summary-title">
        <div className="order-details-heading"><div><p className="section-kicker">Order summary</p><h2 id="order-summary-title">Your Rove kit</h2></div><span>{new Date(order.createdAtUtc).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></div>
        <div className="order-detail-lines">
          {order.items.map((item) => (
            <div className="order-detail-item" key={item.productId}>
              <div className="order-detail-image"><Image src={item.imageUrl} alt="" fill sizes="58px" /><span>{item.quantity}</span></div>
              <span>{item.productName}</span>
              <strong>{formatPrice(item.unitPriceInPaise * item.quantity)}</strong>
            </div>
          ))}
        </div>
        <div className="summary-lines">
          <div><span>Subtotal</span><span>{formatPrice(order.subtotalInPaise)}</span></div>
          <div><span>Delivery</span><span>{order.shippingInPaise === 0 ? "Free" : formatPrice(order.shippingInPaise)}</span></div>
        </div>
        <div className="summary-total"><span>Total</span><strong>{formatPrice(order.totalInPaise)}</strong></div>
        <div className="order-detail-footer">
          <span>{paid ? "Payment confirmed" : "Payment status"}</span>
          <strong className={paid ? "payment-state paid" : "payment-state pending"}>{paid ? "Paid" : failed ? "Failed" : "Pending"}</strong>
        </div>
      </section>

      <Link className="section-link order-back-to-shop" href="/shop">Back to the shop <ArrowRight size={16} /></Link>
    </main>
  );
}
