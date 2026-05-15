import { ExternalLink, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import {
  getAdminProducts,
  getCategories,
  importProductByUrl,
  refreshProduct,
  runQualityCheck,
  updateProductAdmin,
} from "../data/catalog";
import type { Category, Product, ProductStatus } from "../lib/types";
import { formatDate, formatMoney } from "../utils/format";

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [url, setUrl] = useState("");
  const [activate, setActivate] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Record<string, Partial<Product>>>({});

  async function load() {
    setLoading(true);
    const [productRows, categoryRows] = await Promise.all([getAdminProducts(), getCategories()]);
    setProducts(productRows);
    setCategories(categoryRows);
    setLoading(false);
  }

  useEffect(() => {
    void load().catch((error) => {
      setMessage(error.message);
      setLoading(false);
    });
  }, []);

  async function handleImport(event: FormEvent) {
    event.preventDefault();
    setMessage("Importando produto...");
    try {
      await importProductByUrl(url, activate);
      setUrl("");
      setMessage("Produto importado. Revise qualidade, categoria e ativação.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }

  function patchEdit(productId: string, values: Partial<Product>) {
    setEditing((current) => ({
      ...current,
      [productId]: {
        ...current[productId],
        ...values,
      },
    }));
  }

  async function saveProduct(product: Product) {
    const draft = editing[product.id] ?? {};
    await updateProductAdmin(product.id, {
      title: draft.title ?? product.title,
      description: draft.description ?? product.description,
      price: draft.price === undefined ? product.price : draft.price,
      status: (draft.status ?? product.status) as ProductStatus,
      category_id: draft.category_id === undefined ? product.category_id : draft.category_id,
    });
    setEditing((current) => {
      const next = { ...current };
      delete next[product.id];
      return next;
    });
    await load();
  }

  async function handleRefresh(productId: string) {
    setMessage("Atualizando produto na origem...");
    await refreshProduct(productId);
    setMessage("Produto atualizado.");
    await load();
  }

  async function handleQuality(productId: string) {
    setMessage("Rodando quality check...");
    await runQualityCheck(productId);
    setMessage("Quality check concluído.");
    await load();
  }

  return (
    <section className="admin-section">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Produtos</h1>
          <p>Importe links, edite dados e controle se o produto aparece na loja.</p>
        </div>
      </div>

      <form className="admin-card import-form" onSubmit={handleImport}>
        <label>
          Link do Mercado Livre
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://produto.mercadolivre.com.br/MLB-..."
            required
          />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={activate} onChange={(event) => setActivate(event.target.checked)} />
          Ativar automaticamente se o link afiliado estiver configurado
        </label>
        <button className="primary-button" type="submit">
          Importar produto
        </button>
      </form>

      {message ? <p className="form-message">{message}</p> : null}
      {loading ? <div className="empty-state">Carregando produtos...</div> : null}

      <div className="admin-table">
        {products.map((product) => {
          const draft = editing[product.id] ?? {};
          return (
            <article className="admin-row" key={product.id}>
              <img src={product.thumbnail_url ?? "/icons/icon.svg"} alt="" />
              <div className="admin-row-main">
                <input
                  value={draft.title ?? product.title}
                  onChange={(event) => patchEdit(product.id, { title: event.target.value })}
                  aria-label="Título"
                />
                <textarea
                  value={draft.description ?? product.description ?? ""}
                  onChange={(event) => patchEdit(product.id, { description: event.target.value })}
                  aria-label="Descrição"
                />
                <div className="admin-row-fields">
                  <label>
                    Preço
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.price === undefined ? product.price ?? "" : draft.price ?? ""}
                      onChange={(event) =>
                        patchEdit(product.id, { price: event.target.value ? Number(event.target.value) : null })
                      }
                    />
                  </label>
                  <label>
                    Categoria
                    <select
                      value={draft.category_id === undefined ? product.category_id ?? "" : draft.category_id ?? ""}
                      onChange={(event) =>
                        patchEdit(product.id, { category_id: event.target.value ? event.target.value : null })
                      }
                    >
                      <option value="">Sem categoria</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Status
                    <select
                      value={draft.status ?? product.status}
                      onChange={(event) => patchEdit(product.id, { status: event.target.value as ProductStatus })}
                    >
                      <option value="draft">Rascunho</option>
                      <option value="active">Ativo</option>
                      <option value="inactive">Inativo</option>
                      <option value="archived">Arquivado</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="admin-row-side">
                <strong>{formatMoney(product.price, product.currency)}</strong>
                <span>Qualidade {product.quality_score}/100</span>
                <span>Sincronizado: {formatDate(product.last_synced_at)}</span>
                <div className="admin-row-actions">
                  <button className="icon-button" type="button" onClick={() => saveProduct(product)} title="Salvar">
                    <Save size={17} />
                  </button>
                  <button className="icon-button" type="button" onClick={() => handleRefresh(product.id)} title="Atualizar">
                    <RefreshCw size={17} />
                  </button>
                  <button className="icon-button" type="button" onClick={() => handleQuality(product.id)} title="Qualidade">
                    <ShieldCheck size={17} />
                  </button>
                  <a className="icon-button" href={product.source_url} target="_blank" rel="noreferrer" title="Abrir origem">
                    <ExternalLink size={17} />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
