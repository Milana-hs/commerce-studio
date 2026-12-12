export function formatPrice(amountInPaise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountInPaise / 100);
}

export function getShippingCost(subtotalInPaise: number): number {
  return subtotalInPaise >= 250_000 ? 0 : 9_900;
}
