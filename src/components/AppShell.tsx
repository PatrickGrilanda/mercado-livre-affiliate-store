import { ChevronDown, Menu, Search, ShoppingBag, SlidersHorizontal, UserRound } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import type { Category, StoreSettings } from "../lib/types";

type AppShellProps = {
  settings: StoreSettings;
  categories: Category[];
};

type CategoryNode = Category & {
  children: CategoryNode[];
};

export function AppShell({ settings, categories }: AppShellProps) {
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const categoryTree = useMemo(() => buildCategoryTree(categories), [categories]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (term.trim()) params.set("q", term.trim());
    navigate(`/categoria/todos?${params.toString()}`);
  }

  return (
    <div className="store-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <ShoppingBag size={22} />
          </span>
          <span>
            <strong>{settings.store_name}</strong>
            <small>{settings.tagline}</small>
          </span>
        </Link>

        <form className="searchbar" onSubmit={handleSearch}>
          <Search size={18} />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Buscar produtos, categorias ou marcas"
          />
          <button type="submit">Buscar</button>
        </form>

        <nav className="top-actions" aria-label="Ações principais">
          <button className="icon-button mobile-only" type="button" onClick={() => setOpen((value) => !value)}>
            <Menu size={20} />
          </button>
          <Link to="/categoria/todos" className="icon-link">
            <SlidersHorizontal size={18} />
            <span>Filtros</span>
          </Link>
          <Link to="/admin/produtos" className="icon-link">
            <UserRound size={18} />
            <span>Admin</span>
          </Link>
        </nav>
      </header>

      <nav className={`category-strip ${open ? "is-open" : ""}`} aria-label="Categorias">
        <Link className="category-pill" to="/categoria/todos">
          Todos
        </Link>
        {categoryTree.map((category) => (
          <div className="category-menu" key={category.id}>
            <Link className="category-trigger" to={`/categoria/${category.slug}`}>
              {category.name}
              {category.children.length > 0 ? <ChevronDown size={16} /> : null}
            </Link>
            {category.children.length > 0 ? (
              <div className="category-dropdown">
                <div className="category-dropdown-head">
                  <strong>{category.name}</strong>
                  <Link to={`/categoria/${category.slug}`}>Ver tudo</Link>
                </div>
                <div className="subcategory-grid">
                  {category.children.map((subcategory) => (
                    <div className="subcategory-column" key={subcategory.id}>
                      <Link className="subcategory-link" to={`/categoria/${subcategory.slug}`}>
                        {subcategory.name}
                      </Link>
                      {subcategory.children.map((type) => (
                        <Link className="type-link" key={type.id} to={`/categoria/${type.slug}`}>
                          {type.name}
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ))}
      </nav>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <strong>{settings.store_name}</strong>
        <span>Compra concluída diretamente na loja parceira pelo link afiliado.</span>
      </footer>
    </div>
  );
}

function buildCategoryTree(categories: Category[]) {
  const nodes = new Map<string, CategoryNode>();

  for (const category of categories) {
    nodes.set(category.id, { ...category, children: [] });
  }

  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    if (node.parent_id && nodes.has(node.parent_id)) {
      nodes.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortByOrder = (items: CategoryNode[]) => {
    items.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    for (const item of items) {
      sortByOrder(item.children);
    }
    return items;
  };

  return sortByOrder(roots);
}
