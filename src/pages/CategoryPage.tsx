import { SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { FiltersPanel } from "../components/FiltersPanel";
import { ProductGrid } from "../components/ProductGrid";
import { getProducts } from "../data/catalog";
import type { Category, Product, ProductFilters } from "../lib/types";

export function CategoryPage({ categories }: { categories: Category[] }) {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const filters = useMemo<ProductFilters>(() => {
    const slug = params.slug === "todos" ? undefined : params.slug;
    return {
      categorySlug: slug,
      search: searchParams.get("q") ?? undefined,
      minPrice: numberParam(searchParams.get("min")),
      maxPrice: numberParam(searchParams.get("max")),
      onlyFull: searchParams.get("full") === "1",
      maxDeliveryDays: numberParam(searchParams.get("delivery")),
      arrival: (searchParams.get("arrival") as ProductFilters["arrival"]) ?? "all",
      sort: (searchParams.get("sort") as ProductFilters["sort"]) ?? "recent",
    };
  }, [params.slug, searchParams]);

  useEffect(() => {
    setLoading(true);
    void getProducts(filters)
      .then(setProducts)
      .finally(() => setLoading(false));
  }, [filters]);

  function handleFilterChange(next: ProductFilters) {
    const query = new URLSearchParams();
    if (next.search) query.set("q", next.search);
    if (next.minPrice != null) query.set("min", String(next.minPrice));
    if (next.maxPrice != null) query.set("max", String(next.maxPrice));
    if (next.onlyFull) query.set("full", "1");
    if (next.maxDeliveryDays != null) query.set("delivery", String(next.maxDeliveryDays));
    if (next.arrival && next.arrival !== "all") query.set("arrival", next.arrival);
    if (next.sort && next.sort !== "recent") query.set("sort", next.sort);
    setSearchParams(query);
  }

  const selectedCategory = categories.find((category) => category.slug === filters.categorySlug);

  return (
    <section className="catalog-layout">
      <FiltersPanel categories={categories} filters={filters} onChange={handleFilterChange} />
      <div className="catalog-results">
        <div className="catalog-heading">
          <div>
            <p className="eyebrow">
              <SlidersHorizontal size={14} /> Catálogo
            </p>
            <h1>{selectedCategory?.name ?? "Todos os produtos"}</h1>
            <p>{selectedCategory?.description ?? "Use os filtros para refinar os produtos importados."}</p>
          </div>
          <strong>{loading ? "..." : products.length} itens</strong>
        </div>
        {loading ? <div className="empty-state">Carregando produtos...</div> : <ProductGrid products={products} />}
      </div>
    </section>
  );
}

function numberParam(value: string | null) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
