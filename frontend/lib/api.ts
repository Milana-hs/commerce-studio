import { ApiError } from "@/lib/types";
import type {
  CreateOrderRequest,
  CreateOrderResponse,
  OrderConfirmation,
  Product,
} from "@/lib/types";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5080").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("The shop API could not be reached. Start the .NET service and try again.", 0);
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { detail?: string; message?: string; title?: string }
      | null;
    throw new ApiError(
      payload?.detail ?? payload?.message ?? payload?.title ?? "The request could not be completed.",
      response.status,
    );
  }

  return (await response.json()) as T;
}

export function getProducts(): Promise<Product[]> {
  return request<Product[]>("/api/products");
}

export function getProduct(slug: string): Promise<Product> {
  return request<Product>(`/api/products/${encodeURIComponent(slug)}`);
}

export function createOrder(payload: CreateOrderRequest): Promise<CreateOrderResponse> {
  return request<CreateOrderResponse>("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function verifyPayment(payload: {
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ orderNumber: string; status: string }> {
  return request("/api/payments/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getOrder(orderNumber: string): Promise<OrderConfirmation> {
  return request<OrderConfirmation>(`/api/orders/${encodeURIComponent(orderNumber)}`);
}
