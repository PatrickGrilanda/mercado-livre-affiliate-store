export type AffiliateSource = {
  id: string;
  name: string;
  slug: string;
  source_type: "mercado_livre" | "generic";
  site_code: string | null;
  affiliate_id: string | null;
  affiliate_tool_id: string | null;
  affiliate_url_pattern: string | null;
  is_active: boolean;
};

export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
};

export type ProductImage = {
  id: string;
  product_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
};

export type ProductSpec = {
  id: string;
  product_id: string;
  name: string;
  value: string;
  source_key: string | null;
  sort_order: number;
};

export type ProductStatus = "draft" | "active" | "inactive" | "archived";
export type QualityStatus = "pending" | "approved" | "warning" | "blocked";

export type Product = {
  id: string;
  source_id: string;
  category_id: string | null;
  source_product_id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number | null;
  original_price: number | null;
  currency: string;
  thumbnail_url: string | null;
  source_url: string;
  permalink: string | null;
  affiliate_url: string;
  is_full: boolean;
  delivery_days_min: number | null;
  delivery_days_max: number | null;
  available_quantity: number | null;
  sold_quantity: number | null;
  status: ProductStatus;
  source_status: string | null;
  quality_status: QualityStatus;
  quality_score: number;
  first_seen_at: string;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
  affiliate_sources?: AffiliateSource | null;
  product_images?: ProductImage[];
  product_specs?: ProductSpec[];
};

export type StoreSettings = {
  store_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  primary_color: string;
  accent_color: string;
};

export type SchedulerConfig = {
  id: string;
  source_id: string;
  name: string;
  query: string;
  source_category_id: string | null;
  min_price: number | null;
  max_price: number | null;
  interval_minutes: number;
  max_items: number;
  auto_activate: boolean;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string;
};

export type ProductFilters = {
  search?: string;
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  onlyFull?: boolean;
  maxDeliveryDays?: number;
  arrival?: "all" | "today" | "week" | "month";
  sort?: "recent" | "price_asc" | "price_desc" | "quality";
};
