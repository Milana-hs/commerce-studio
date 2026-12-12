export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  color: string;
  material: string;
  priceInPaise: number;
  compareAtPriceInPaise: number | null;
  stockQuantity: number;
  isFeatured: boolean;
  createdAtUtc: string;
};

export type CartEntry = {
  product: Product;
  quantity: number;
};

export type CreateOrderRequest = {
  items: { productId: string; quantity: number }[];
  customer: { name: string; email: string; phone: string };
  shippingAddress: {
    line1: string;
    line2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
};

export type CreateOrderResponse = {
  orderNumber: string;
  razorpayOrderId: string;
  amountInPaise: number;
  subtotalInPaise: number;
  shippingInPaise: number;
  currency: string;
  keyId: string;
};

export type OrderLine = {
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  unitPriceInPaise: number;
  quantity: number;
};

export type OrderConfirmation = {
  orderNumber: string;
  status: "pending_payment" | "paid" | "payment_failed" | string;
  currency: string;
  subtotalInPaise: number;
  shippingInPaise: number;
  totalInPaise: number;
  createdAtUtc: string;
  paidAtUtc: string | null;
  items: OrderLine[];
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
