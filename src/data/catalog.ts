import { isSupabaseConfigured, requireSupabase, supabase } from "../lib/supabase";
import type {
  Category,
  Product,
  ProductFilters,
  ProductStatus,
  SchedulerConfig,
  StoreSettings,
} from "../lib/types";
import { demoCategories, demoProducts, demoSettings } from "./demoData";

const PRODUCT_SELECT =
  "*, categories:category_id(*), affiliate_sources:source_id(*), product_images(*), product_specs(*)";

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured || !supabase) {
    return demoSettings;
  }

  const { data, error } = await supabase.from("store_settings").select("*").single();
  if (error || !data) {
    return demoSettings;
  }
  return data;
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured || !supabase) {
    return demoCategories;
  }

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    return filterDemoProducts(filters);
  }

  let query = supabase.from("products").select(PRODUCT_SELECT).eq("status", "active");

  if (filters.search) {
    query = query.ilike("title", `%${filters.search}%`);
  }
  if (filters.minPrice != null) {
    query = query.gte("price", filters.minPrice);
  }
  if (filters.maxPrice != null) {
    query = query.lte("price", filters.maxPrice);
  }
  if (filters.onlyFull) {
    query = query.eq("is_full", true);
  }
  if (filters.maxDeliveryDays != null) {
    query = query.lte("delivery_days_max", filters.maxDeliveryDays);
  }
  if (filters.categorySlug) {
    const categories = await getCategories();
    const category = categories.find((item) => item.slug === filters.categorySlug);
    if (category) {
      query = query.in("category_id", getCategoryAndDescendantIds(categories, category.id));
    }
  }
  if (filters.arrival && filters.arrival !== "all") {
    const from = new Date();
    if (filters.arrival === "today") {
      from.setHours(0, 0, 0, 0);
    } else if (filters.arrival === "week") {
      from.setDate(from.getDate() - 7);
    } else {
      from.setMonth(from.getMonth() - 1);
    }
    query = query.gte("first_seen_at", from.toISOString());
  }

  const sort = filters.sort ?? "recent";
  if (sort === "price_asc") query = query.order("price", { ascending: true, nullsFirst: false });
  if (sort === "price_desc") query = query.order("price", { ascending: false, nullsFirst: false });
  if (sort === "quality") query = query.order("quality_score", { ascending: false });
  if (sort === "recent") query = query.order("first_seen_at", { ascending: false });

  const { data, error } = await query.limit(80);
  if (error) throw error;
  return normalizeProductList(data ?? []);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured || !supabase) {
    return demoProducts.find((product) => product.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeProduct(data) : null;
}

export async function getAdminProducts(): Promise<Product[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("products")
    .select(PRODUCT_SELECT)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return normalizeProductList(data ?? []);
}

export async function updateProductAdmin(
  id: string,
  values: Partial<{
    title: string;
    description: string | null;
    price: number | null;
    status: ProductStatus;
    category_id: string | null;
  }>,
) {
  const client = requireSupabase();
  const { error } = await client.from("products").update(values).eq("id", id);
  if (error) throw error;
}

export async function importProductByUrl(url: string, activate: boolean) {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke("import-product", {
    body: { url, activate },
  });
  if (error) throw error;
  return data;
}

export async function refreshProduct(productId: string) {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke("refresh-product", {
    body: { product_id: productId },
  });
  if (error) throw error;
  return data;
}

export async function runQualityCheck(productId?: string) {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke("quality-check", {
    body: productId ? { product_id: productId } : {},
  });
  if (error) throw error;
  return data;
}

export async function getSchedulers(): Promise<SchedulerConfig[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("scheduler_configs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function upsertScheduler(
  scheduler: Partial<SchedulerConfig> & {
    name: string;
    query: string;
    source_id?: string;
  },
) {
  const client = requireSupabase();
  const sourceId = scheduler.source_id ?? (await getMercadoLivreSourceId());
  const payload = {
    source_id: sourceId,
    name: scheduler.name,
    query: scheduler.query,
    source_category_id: scheduler.source_category_id ?? null,
    min_price: scheduler.min_price ?? null,
    max_price: scheduler.max_price ?? null,
    interval_minutes: scheduler.interval_minutes ?? 360,
    max_items: scheduler.max_items ?? 24,
    auto_activate: scheduler.auto_activate ?? false,
    is_active: scheduler.is_active ?? true,
  };

  const request = scheduler.id
    ? client.from("scheduler_configs").update(payload).eq("id", scheduler.id)
    : client.from("scheduler_configs").insert(payload);

  const { error } = await request;
  if (error) throw error;
}

export async function runSchedulerNow(schedulerId: string) {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke("run-scheduler", {
    body: { scheduler_id: schedulerId },
  });
  if (error) throw error;
  return data;
}

async function getMercadoLivreSourceId() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("affiliate_sources")
    .select("id")
    .eq("slug", "mercado-livre")
    .single();
  if (error || !data) throw error ?? new Error("Mercado Livre source not found");
  return data.id as string;
}

function normalizeProductList(rows: unknown[]): Product[] {
  return rows.map((row) => normalizeProduct(row));
}

function normalizeProduct(row: any): Product {
  return {
    ...row,
    price: row.price == null ? null : Number(row.price),
    original_price: row.original_price == null ? null : Number(row.original_price),
    product_images: [...(row.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    product_specs: [...(row.product_specs ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  };
}

function filterDemoProducts(filters: ProductFilters) {
  let products = demoProducts.slice();
  if (filters.categorySlug) {
    const category = demoCategories.find((item) => item.slug === filters.categorySlug);
    const categoryIds = category ? getCategoryAndDescendantIds(demoCategories, category.id) : [];
    products = products.filter((product) => product.category_id && categoryIds.includes(product.category_id));
  }
  if (filters.search) {
    const search = filters.search.toLowerCase();
    products = products.filter((product) => product.title.toLowerCase().includes(search));
  }
  if (filters.minPrice != null) {
    products = products.filter((product) => (product.price ?? 0) >= filters.minPrice!);
  }
  if (filters.maxPrice != null) {
    products = products.filter((product) => (product.price ?? 0) <= filters.maxPrice!);
  }
  if (filters.onlyFull) {
    products = products.filter((product) => product.is_full);
  }
  if (filters.maxDeliveryDays != null) {
    products = products.filter(
      (product) => (product.delivery_days_max ?? Number.MAX_SAFE_INTEGER) <= filters.maxDeliveryDays!,
    );
  }

  if (filters.sort === "price_asc") {
    products.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  } else if (filters.sort === "price_desc") {
    products.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  } else if (filters.sort === "quality") {
    products.sort((a, b) => b.quality_score - a.quality_score);
  } else {
    products.sort((a, b) => Date.parse(b.first_seen_at) - Date.parse(a.first_seen_at));
  }

  return products;
}

function getCategoryAndDescendantIds(categories: Category[], categoryId: string) {
  const ids = new Set<string>([categoryId]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const category of categories) {
      if (category.parent_id && ids.has(category.parent_id) && !ids.has(category.id)) {
        ids.add(category.id);
        changed = true;
      }
    }
  }

  return [...ids];
}
