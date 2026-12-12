"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/context/cart-context";

export function SiteHeader() {
  const { itemCount } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="announcement-bar">
        <span>Free delivery on orders over ₹2,500</span>
        <span className="announcement-side">Made to move. Made to last.</span>
      </div>
      <header className="site-header">
        <div className="header-inner page-frame">
          <Link className="brand-lockup" href="/" aria-label="Rove Supply home" onClick={closeMenu}>
            <span className="brand-mark" aria-hidden="true"><ArrowUpRight size={18} strokeWidth={2.4} /></span>
            <span className="brand-name">rove<span>supply</span></span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            <Link href="/shop">Shop all</Link>
            <Link href="/shop">Bags & packs</Link>
            <Link href="/#our-approach">Our approach</Link>
          </nav>

          <div className="header-actions">
            <Link className="icon-button search-link" href="/shop" aria-label="Search products">
              <Search size={19} strokeWidth={1.8} />
            </Link>
            <Link className="bag-link" href="/cart" aria-label={`Shopping bag, ${itemCount} items`}>
              <ShoppingBag size={19} strokeWidth={1.8} />
              <span className="bag-label">Bag</span>
              <span className="bag-count">{itemCount}</span>
            </Link>
            <button
              className="icon-button mobile-menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              className="mobile-nav"
              aria-label="Mobile navigation"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <Link href="/shop" onClick={closeMenu}>Shop all</Link>
              <Link href="/shop" onClick={closeMenu}>Bags & packs</Link>
              <Link href="/#our-approach" onClick={closeMenu}>Our approach</Link>
              <Link href="/cart" onClick={closeMenu}>Your bag ({itemCount})</Link>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
