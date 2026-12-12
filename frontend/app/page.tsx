"use client";

import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Leaf, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useProducts } from "@/lib/use-products";
import { ErrorState, LoadingState } from "@/components/catalog-state";
import { ProductGrid } from "@/components/product-grid";

const categoryTiles = [
  {
    name: "Bags & packs",
    category: "Bags",
    note: "Carry the day",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85",
    tone: "sage",
  },
  {
    name: "Bottles",
    category: "Bottles",
    note: "Refill, repeat",
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85",
    tone: "blue",
  },
  {
    name: "Organizers",
    category: "Organizers",
    note: "A place for small things",
    image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85",
    tone: "lime",
  },
];

export default function HomePage() {
  const { products, loading, error, retry } = useProducts();
  const featured = products.filter((product) => product.isFeatured).slice(0, 4);
  const heroProduct = products.find((product) => product.slug === "transit-rolltop-pack");
  const heroImage = heroProduct?.imageUrl ?? categoryTiles[0].image;

  return (
    <main>
      <section className="hero-section page-frame">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow"><span className="eyebrow-dot" />Carry goods for the everyday outside</p>
          <h1>Carry less fuss.<br />Make room for the day.</h1>
          <p className="hero-description">
            Useful bags and small things for wherever the day takes you. Thought through, built to move, ready to go again.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/shop">Shop the collection <ArrowRight size={17} /></Link>
            <Link className="hero-text-link" href="#new-arrivals">Meet the new arrivals <ArrowUpRight size={15} /></Link>
          </div>
          <div className="hero-proof">
            <span className="hero-proof-check"><Check size={14} /></span>
            <span>Free delivery on orders over ₹2,500</span>
          </div>
        </motion.div>

        <motion.div
          className="hero-image-panel"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          <Image src={heroImage} alt="Rove everyday carry bag ready for the road" fill priority sizes="(max-width: 760px) 100vw, 56vw" />
          <div className="hero-image-shade" />
          <div className="hero-image-caption">
            <span className="hero-caption-index">ROVE / 01</span>
            <span>Made for the miles between here and there</span>
          </div>
          <div className="hero-sticker" aria-hidden="true"><span>Built to<br />go again</span><ArrowUpRight size={17} /></div>
          <div className="hero-image-meta"><span>Transit rolltop pack</span><span>01 / 08</span></div>
        </motion.div>
      </section>

      <section className="category-section page-frame" aria-labelledby="category-heading">
        <div className="section-heading category-heading">
          <div><p className="section-kicker">Find your everyday</p><h2 id="category-heading">Carry it your way.</h2></div>
          <Link className="section-link" href="/shop">Shop everything <ArrowUpRight size={16} /></Link>
        </div>
        <div className="category-grid">
          {categoryTiles.map((tile, index) => (
            <Link className={`category-tile category-${tile.tone}`} href={`/shop?category=${tile.category}`} key={tile.category}>
              <Image src={tile.image} alt="" fill sizes="(max-width: 760px) 90vw, 33vw" />
              <span className="category-number">0{index + 1}</span>
              <span className="category-tile-copy"><small>{tile.note}</small><strong>{tile.name}</strong></span>
              <span className="category-tile-arrow"><ArrowUpRight size={18} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="arrival-section page-frame" id="new-arrivals" aria-labelledby="arrival-heading">
        <div className="section-heading">
          <div><p className="section-kicker">Fresh off the workbench</p><h2 id="arrival-heading">New arrivals</h2></div>
          <Link className="section-link" href="/shop">See the full collection <ArrowUpRight size={16} /></Link>
        </div>
        {loading && <LoadingState label="Finding the good stuff" />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {!loading && !error && <ProductGrid products={featured} />}
      </section>

      <section className="approach-section" id="our-approach">
        <div className="page-frame approach-layout">
          <div className="approach-intro">
            <p className="section-kicker section-kicker-light">Good things earn their place</p>
            <h2>Built for the days<br />you didn’t plan.</h2>
            <p>Less fuss in the details. More room for the part of the day you’ll remember.</p>
            <Link className="approach-link" href="/shop">See how we carry <ArrowRight size={16} /></Link>
          </div>
          <div className="approach-points">
            <article><span className="approach-icon"><ShieldCheck size={20} /></span><div><h3>Ready for weather</h3><p>Water-resistant fabrics and hardware that can handle a surprise shower.</p></div></article>
            <article><span className="approach-icon"><Leaf size={20} /></span><div><h3>Materials with a second life</h3><p>Recycled textiles where they make sense, chosen for the miles ahead.</p></div></article>
            <article><span className="approach-icon"><PackageCheck size={20} /></span><div><h3>Small details, sorted</h3><p>Pockets and closures that help things stay put without getting in your way.</p></div></article>
          </div>
          <div className="approach-stamp"><Truck size={16} /><span>Shipping across India</span></div>
        </div>
      </section>

      <section className="newsletter-strip page-frame">
        <div><p className="section-kicker">A good note, now and then</p><h2>Take the long way.</h2><p>New gear, useful field notes, no weekly noise.</p></div>
        <a className="button button-secondary" href="mailto:hello@rovesupply.in">Say hello <ArrowUpRight size={16} /></a>
      </section>
    </main>
  );
}
