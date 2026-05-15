import { FormEvent, useState } from "react";
import type { Category, ProductFilters } from "../lib/types";

type FiltersPanelProps = {
  categories: Category[];
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
};

export function FiltersPanel({ categories, filters, onChange }: FiltersPanelProps) {
  const [draft, setDraft] = useState<ProductFilters>(filters);

  function update<K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function apply(event: FormEvent) {
    event.preventDefault();
    onChange(draft);
  }

  return (
    <form className="filters-panel" onSubmit={apply}>
      <div className="filters-header">
        <h2>Filtros</h2>
        <button type="button" onClick={() => onChange({ sort: "recent" })}>
          Limpar
        </button>
      </div>

      <label>
        Buscar
        <input
          value={draft.search ?? ""}
          onChange={(event) => update("search", event.target.value)}
          placeholder="Nome, marca ou benefício"
        />
      </label>

      <label>
        Categoria
        <select
          value={draft.categorySlug ?? "todos"}
          onChange={(event) => update("categorySlug", event.target.value === "todos" ? undefined : event.target.value)}
        >
          <option value="todos">Todas</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <div className="filter-pair">
        <label>
          Preço mín.
          <input
            type="number"
            min="0"
            value={draft.minPrice ?? ""}
            onChange={(event) => update("minPrice", event.target.value ? Number(event.target.value) : undefined)}
          />
        </label>
        <label>
          Preço máx.
          <input
            type="number"
            min="0"
            value={draft.maxPrice ?? ""}
            onChange={(event) => update("maxPrice", event.target.value ? Number(event.target.value) : undefined)}
          />
        </label>
      </div>

      <label>
        Chega em até
        <select
          value={draft.maxDeliveryDays ?? ""}
          onChange={(event) =>
            update("maxDeliveryDays", event.target.value ? Number(event.target.value) : undefined)
          }
        >
          <option value="">Qualquer prazo</option>
          <option value="1">1 dia</option>
          <option value="2">2 dias</option>
          <option value="5">5 dias</option>
          <option value="10">10 dias</option>
        </select>
      </label>

      <label>
        Data de chegada na loja
        <select value={draft.arrival ?? "all"} onChange={(event) => update("arrival", event.target.value as any)}>
          <option value="all">Qualquer data</option>
          <option value="today">Hoje</option>
          <option value="week">Últimos 7 dias</option>
          <option value="month">Último mês</option>
        </select>
      </label>

      <label className="check-row">
        <input
          type="checkbox"
          checked={Boolean(draft.onlyFull)}
          onChange={(event) => update("onlyFull", event.target.checked || undefined)}
        />
        Apenas produtos Full
      </label>

      <label>
        Ordenar
        <select value={draft.sort ?? "recent"} onChange={(event) => update("sort", event.target.value as any)}>
          <option value="recent">Mais recentes</option>
          <option value="price_asc">Menor preço</option>
          <option value="price_desc">Maior preço</option>
          <option value="quality">Melhor qualidade</option>
        </select>
      </label>

      <button className="primary-button" type="submit">
        Aplicar filtros
      </button>
    </form>
  );
}
