import { useEffect, useMemo, useState } from "react";
import { CategoryRail } from "../components/CategoryRail";
import { ProductSwiper } from "../components/ProductSwiper";
import { getProducts } from "../data/catalog";
import type { Category, Product, StoreSettings } from "../lib/types";

export function HomePage({ categories }: { settings: StoreSettings; categories: Category[] }) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    void getProducts({ sort: "recent" }).then(setProducts);
  }, []);

  const fullProducts = useMemo(() => products.filter((product) => product.is_full), [products]);
  const dealProducts = useMemo(
    () => products.filter((product) => product.original_price && product.price && product.original_price > product.price),
    [products],
  );
  return (
    <>
      <ProductSwiper eyebrow="Destaques" title="Produtos selecionados para comprar agora." products={products} />
      <CategoryRail categories={categories} />
      <ProductSwiper eyebrow="Entrega rápida" title="Full e prazos curtos em destaque." products={fullProducts} />
      <ProductSwiper eyebrow="Ofertas selecionadas" title="Preço anterior detectado." products={dealProducts} />
    </>
  );
}
