import { ArrowRight } from "lucide-react";
import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { ProductCard } from "./ProductCard";

export function ProductSwiper({
  title,
  eyebrow,
  products,
}: {
  title: string;
  eyebrow: string;
  products: Product[];
}) {
  if (products.length === 0) {
    return null;
  }

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <h2>{eyebrow}</h2>
          <p>{title}</p>
        </div>
        <Link to="/categoria/todos" className="text-link">
          Ver todos <ArrowRight size={16} />
        </Link>
      </div>
      <Swiper
        modules={[Navigation]}
        navigation
        spaceBetween={24}
        slidesPerView={1.15}
        breakpoints={{
          620: { slidesPerView: 2.15 },
          900: { slidesPerView: 3.15 },
          1180: { slidesPerView: 4.15 },
        }}
      >
        {products.map((product) => (
          <SwiperSlide key={product.id}>
            <ProductCard product={product} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
