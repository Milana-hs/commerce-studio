"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CartEntry, Product } from "@/lib/types";

type CartContextValue = {
  items: CartEntry[];
  itemCount: number;
  subtotalInPaise: number;
  notice: string | null;
  addItem: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

const CART_STORAGE_KEY = "rove-cart-v1";
const EMPTY_CART = "[]";
const CartContext = createContext<CartContextValue | undefined>(undefined);
const cartListeners = new Set<() => void>();
let volatileCartSnapshot = EMPTY_CART;

function getCartSnapshot(): string {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const saved = window.localStorage.getItem(CART_STORAGE_KEY);
    if (saved !== null) {
      volatileCartSnapshot = saved;
      return saved;
    }
  } catch {
    return volatileCartSnapshot;
  }
  return volatileCartSnapshot;
}

function getServerCartSnapshot(): string {
  return EMPTY_CART;
}

function subscribeToCart(listener: () => void) {
  cartListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    cartListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function parseCart(snapshot: string): CartEntry[] {
  try {
    const parsed = JSON.parse(snapshot) as CartEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry) => entry?.product?.id && Number.isFinite(entry.quantity) && entry.quantity > 0,
    );
  } catch {
    return [];
  }
}

function updateCart(transform: (current: CartEntry[]) => CartEntry[]) {
  const nextSnapshot = JSON.stringify(transform(parseCart(getCartSnapshot())));
  volatileCartSnapshot = nextSnapshot;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, nextSnapshot);
  } catch {
    // Keep the in-memory cart usable when the browser blocks local storage.
  }
  cartListeners.forEach((listener) => listener());
}

export function CartProvider({ children }: { children: ReactNode }) {
  const cartSnapshot = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerCartSnapshot);
  const items = useMemo(() => parseCart(cartSnapshot), [cartSnapshot]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    if (product.stockQuantity < 1) return;
    updateCart((current) => {
      const existing = current.find((entry) => entry.product.id === product.id);
      if (!existing) {
        return [...current, { product, quantity: Math.min(quantity, product.stockQuantity) }];
      }
      return current.map((entry) =>
        entry.product.id === product.id
          ? {
              product,
              quantity: Math.min(entry.quantity + quantity, product.stockQuantity),
            }
          : entry,
      );
    });
    setNotice(`${product.name} added to your bag`);
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1) {
      updateCart((current) => current.filter((entry) => entry.product.id !== productId));
      return;
    }
    updateCart((current) =>
      current.map((entry) =>
        entry.product.id === productId
          ? { ...entry, quantity: Math.min(quantity, entry.product.stockQuantity) }
          : entry,
      ),
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    updateCart((current) => current.filter((entry) => entry.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => updateCart(() => []), []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
    const subtotalInPaise = items.reduce(
      (sum, entry) => sum + entry.product.priceInPaise * entry.quantity,
      0,
    );
    return { items, itemCount, subtotalInPaise, notice, addItem, setQuantity, removeItem, clearCart };
  }, [items, notice, addItem, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
