import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Category } from "../lib/types";

export function CategoryRail({ categories }: { categories: Category[] }) {
  const topLevelCategories = categories.filter((category) => !category.parent_id);

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <h2>Categorias</h2>
          <p>Explore por tipo de produto.</p>
        </div>
        <Link to="/categoria/todos" className="text-link">
          Ver todos <ArrowRight size={16} />
        </Link>
      </div>

      <div className="category-grid">
        {topLevelCategories.map((category) => (
          <Link to={`/categoria/${category.slug}`} className="category-card" key={category.id}>
            <img src={category.image_url ?? "/icons/icon.svg"} alt="" />
            <span>{category.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
