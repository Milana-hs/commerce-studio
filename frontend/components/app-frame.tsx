"use client";

import { AnimatePresence, MotionConfig } from "framer-motion";
import { CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { CartProvider, useCart } from "@/context/cart-context";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

function FrameContent({ children }: { children: ReactNode }) {
  const { notice } = useCart();

  return (
    <MotionConfig reducedMotion="user">
      <SiteHeader />
      {children}
      <SiteFooter />
      <AnimatePresence>
        {notice && (
          <div className="toast" role="status" key={notice}>
            <CircleCheck aria-hidden="true" size={18} />
            <span>{notice}</span>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <FrameContent>{children}</FrameContent>
    </CartProvider>
  );
}
