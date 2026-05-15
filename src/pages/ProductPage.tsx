import { ExternalLink, Share2, ShieldCheck, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProductBySlug } from "../data/catalog";
import type { Product } from "../lib/types";
import { formatDate, formatDelivery, formatMoney, productImage } from "../utils/format";
import { shareProduct } from "../utils/share";

export function ProductPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);

  useEffect(() => {
    if (!slug) return;
    void getProductBySlug(slug).then(setProduct);
  }, [slug]);

  if (product === undefined) {
    return <div className="empty-state">Carregando produto...</div>;
  }

  if (!product) {
    return (
      <div className="empty-state">
        <h1>Produto não encontrado</h1>
        <Link className="primary-button" to="/categoria/todos">
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  async function handleShare() {
    if (!product) return;
    await shareProduct({
      title: product.title,
      text: product.description ?? product.title,
      url: window.location.href,
    });
  }

  return (
    <section className="product-detail">
      <div className="gallery">
        <img src={productImage(product)} alt={product.title} />
        <div className="gallery-thumbs">
          {(product.product_images ?? []).slice(0, 5).map((image) => (
            <img src={image.url} alt={image.alt ?? product.title} key={image.id} />
          ))}
        </div>
      </div>

      <article className="detail-panel">
        <p className="eyebrow">{product.categories?.name ?? "Produto selecionado"}</p>
        <h1>{product.title}</h1>
        <div className="detail-price">
          <strong>{formatMoney(product.price, product.currency)}</strong>
          {product.original_price ? <span>{formatMoney(product.original_price, product.currency)}</span> : null}
        </div>

        <div className="detail-badges">
          {product.is_full ? <span className="pill full-pill">Mercado Livre Full</span> : null}
          <span className="pill">
            <Truck size={15} /> {formatDelivery(product.delivery_days_min, product.delivery_days_max)}
          </span>
          <span className="pill">
            <ShieldCheck size={15} /> Qualidade {product.quality_score}/100
          </span>
        </div>

        <p className="description">{product.description ?? "Descrição ainda não importada da origem."}</p>

        <div className="detail-actions">
          <a className="primary-button" href={product.affiliate_url} target="_blank" rel="noreferrer sponsored">
            Comprar na loja <ExternalLink size={18} />
          </a>
          <button className="secondary-button" type="button" onClick={handleShare}>
            <Share2 size={18} /> Compartilhar
          </button>
        </div>

        <dl className="fact-list">
          <div>
            <dt>Origem</dt>
            <dd>{product.affiliate_sources?.name ?? "Mercado Livre"}</dd>
          </div>
          <div>
            <dt>Estoque detectado</dt>
            <dd>{product.available_quantity ?? "Não informado"}</dd>
          </div>
          <div>
            <dt>Última atualização</dt>
            <dd>{formatDate(product.last_synced_at)}</dd>
          </div>
        </dl>
      </article>

      <section className="specs-section">
        <h2>Especificações importadas</h2>
        {product.product_specs?.length ? (
          <div className="spec-grid">
            {product.product_specs.map((spec) => (
              <div key={spec.id}>
                <strong>{spec.name}</strong>
                <span>{spec.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <p>Sem especificações estruturadas importadas para este produto.</p>
        )}
      </section>
    </section>
  );
}
