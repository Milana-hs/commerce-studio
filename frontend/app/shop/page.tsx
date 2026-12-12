"use client";

import { ArrowUpDown, Search, SlidersHorizontal } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ErrorState, LoadingState } from "@/components/catalog-state";
import { ProductGrid } from "@/components/product-grid";
import { useProducts } from "@/lib/use-products";

const categories = ["All gear", "Bags", "Bottles", "Organizers"];

function ShopContents() {
  const searchParams = useSearchParams();
  const { products, loading, error, retry } = useProducts();
  const requestedCategory = searchParams.get("category");
  const [category, setCategory] = useState(
    requestedCategory && categories.includes(requestedCategory) ? requestedCategory : "All gear",
  );
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [sort, setSort] = useState("featured");

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    const filtered = products.filter((product) => {
      const categoryMatches = category === "All gear" || product.category === category;
      const searchMatches = !term || `${product.name} ${product.category} ${product.description}`.toLocaleLowerCase().includes(term);
      return categoryMatches && searchMatches;
    });

    return filtered.sort((first, second) => {
      if (sort === "price-low") return first.priceInPaise - second.priceInPaise;
      if (sort === "price-high") return second.priceInPaise - first.priceInPaise;
      return Number(second.isFeatured) - Number(first.isFeatured) ||
        new Date(second.createdAtUtc).getTime() - new Date(first.createdAtUtc).getTime();
    });
  }, [category, products, search, sort]);

  return (
    <main className="shop-page page-frame">
      <div className="shop-intro">
        <p className="section-kicker">The Rove collection</p>
        <h1>Good gear.<br className="shop-title-break" /> No extra fuss.</h1>
        <p>Carry-ready bags, bottles, and small things for wherever the day takes you.</p>
      </div>

      <div className="shop-toolbar">
        <div className="shop-category-tabs" aria-label="Filter products by category">
          {categories.map((item) => (
            <button
              className={category === item ? "category-tab active" : "category-tab"}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
              key={item}
            >{item}</button>
          ))}
        </div>
        <div className="shop-controls">
          <label className="shop-search">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Search the collection</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the collection" />
          </label>
          <label className="sort-control">
            <ArrowUpDown size={16} aria-hidden="true" />
            <span className="sr-only">Sort products</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      <div className="shop-result-line">
        <span>{loading ? "Finding your gear" : `${filteredProducts.length} ${filteredProducts.length === 1 ? "piece" : "pieces"}`}</span>
        <span><SlidersHorizontal size={14} /> Designed to get used</span>
      </div>

      {loading && <LoadingState label="Loading the collection" />}
      {error && <ErrorState message={error} onRetry={retry} />}
      {!loading && !error && <ProductGrid products={filteredProducts} />}
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<main className="shop-page page-frame"><LoadingState label="Opening the collection" /></main>}>
      <ShopContents />
    </Suspense>
  );
}
