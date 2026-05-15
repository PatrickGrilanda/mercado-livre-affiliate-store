import { ExternalLink, Share2, Star } from "lucide-react";
import { Link } from "react-router-dom";
import type { Product } from "../lib/types";
import { formatMoney, productImage } from "../utils/format";
import { shareProduct } from "../utils/share";

export function ProductCard({ product }: { product: Product }) {
  const hasOffer = Boolean(product.original_price && product.price && product.original_price > product.price);

  async function handleShare() {
    await shareProduct({
      title: product.title,
      text: product.description ?? product.title,
      url: `${window.location.origin}/produto/${product.slug}`,
    });
  }

  return (
    <article className="product-card">
      <Link to={`/produto/${product.slug}`} className="product-image">
        <img src={productImage(product)} alt={product.title} loading="lazy" />
        <div className="product-badges">
          {product.is_full ? <span className="pill full-pill">Full</span> : null}
          {hasOffer ? <span className="pill discount-pill">Oferta</span> : null}
        </div>
      </Link>
      <button className="image-action" type="button" onClick={handleShare} aria-label="Compartilhar produto">
        <Share2 size={18} />
      </button>
      <div className="product-body">
        <Link to={`/produto/${product.slug}`} className="product-title">
          {product.title}
        </Link>
        <div className="product-card-footer">
          <span className="rating-pill">
            <Star size={13} fill="currentColor" /> {Math.max(4.6, product.quality_score / 20).toFixed(1)}
          </span>
          <span className="product-price">{formatMoney(product.price, product.currency)}</span>
        </div>
      </div>
      <div className="product-actions">
        <a className="buy-button" href={product.affiliate_url} target="_blank" rel="noreferrer sponsored">
          Comprar <ExternalLink size={16} />
        </a>
      </div>
    </article>
  );
}
