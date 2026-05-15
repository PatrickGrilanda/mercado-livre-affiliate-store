import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import type { NormalizedProduct } from "./mercadoLivre.ts";
import { buildAffiliateUrl } from "./affiliate.ts";

type SourceRow = {
  id: string;
  affiliate_id: string | null;
  affiliate_tool_id: string | null;
  affiliate_url_pattern: string | null;
};

export async function getMercadoLivreSource(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("affiliate_sources")
    .select("id, affiliate_id, affiliate_tool_id, affiliate_url_pattern")
    .eq("slug", "mercado-livre")
    .single();
  if (error || !data) {
    throw new Error(`Mercado Livre source not configured: ${error?.message ?? "not found"}`);
  }
  return data as SourceRow;
}

export async function upsertProduct(
  supabase: SupabaseClient,
  source: SourceRow,
  product: NormalizedProduct,
  options: { activate: boolean; affiliateId?: string; toolId?: string; pattern?: string },
) {
  const affiliate = buildAffiliateUrl({
    sourceUrl: product.permalink ?? product.source_url,
    itemId: product.source_product_id,
    affiliateId: options.affiliateId || source.affiliate_id,
    toolId: options.toolId || source.affiliate_tool_id,
    pattern: options.pattern || source.affiliate_url_pattern,
  });

  const qualityIssues = affiliate.isConfigured ? [] : ["affiliate_url_pattern_missing"];
  const qualityScore = calculateBaseQuality(product, qualityIssues);

  const { data: row, error } = await supabase
    .from("products")
    .upsert(
      {
        source_id: source.id,
        source_product_id: product.source_product_id,
        slug: slugify(`${product.title}-${product.source_product_id}`),
        title: product.title,
        description: product.description,
        price: product.price,
        original_price: product.original_price,
        currency: product.currency,
        thumbnail_url: product.thumbnail_url,
        source_url: product.source_url,
        permalink: product.permalink,
        affiliate_url: affiliate.url,
        is_full: product.is_full,
        delivery_days_min: product.delivery_days_min,
        delivery_days_max: product.delivery_days_max,
        available_quantity: product.available_quantity,
        sold_quantity: product.sold_quantity,
        status: options.activate && affiliate.isConfigured ? "active" : "draft",
        source_status: product.source_status,
        quality_status: qualityScore >= 80 ? "approved" : "warning",
        quality_score: qualityScore,
        metadata: {
          ...product.metadata,
          sourceCategoryId: product.source_category_id,
          affiliateConfigured: affiliate.isConfigured,
        },
        last_synced_at: new Date().toISOString(),
      },
      {
        onConflict: "source_id,source_product_id",
      },
    )
    .select("id, slug")
    .single();

  if (error || !row) {
    throw new Error(`Product upsert failed: ${error?.message ?? "no row returned"}`);
  }

  await Promise.all([
    replaceImages(supabase, row.id, product),
    replaceSpecs(supabase, row.id, product),
  ]);

  await supabase.from("quality_checks").insert({
    product_id: row.id,
    status: qualityScore >= 80 ? "approved" : "warning",
    score: qualityScore,
    issues: qualityIssues,
  });

  return row;
}

async function replaceImages(
  supabase: SupabaseClient,
  productId: string,
  product: NormalizedProduct,
) {
  await supabase.from("product_images").delete().eq("product_id", productId);
  const rows = product.images.map((image, index) => ({
    product_id: productId,
    url: image.url,
    alt: image.alt ?? product.title,
    sort_order: index,
  }));
  if (rows.length > 0) {
    const { error } = await supabase.from("product_images").insert(rows);
    if (error) {
      throw new Error(`Image insert failed: ${error.message}`);
    }
  }
}

async function replaceSpecs(
  supabase: SupabaseClient,
  productId: string,
  product: NormalizedProduct,
) {
  await supabase.from("product_specs").delete().eq("product_id", productId);
  const rows = product.specs.map((spec, index) => ({
    product_id: productId,
    name: spec.name,
    value: spec.value,
    source_key: spec.source_key,
    sort_order: index,
  }));
  if (rows.length > 0) {
    const { error } = await supabase.from("product_specs").insert(rows);
    if (error) {
      throw new Error(`Spec insert failed: ${error.message}`);
    }
  }
}

function calculateBaseQuality(product: NormalizedProduct, issues: string[]) {
  let score = 100;
  if (!product.price) score -= 25;
  if (!product.thumbnail_url && product.images.length === 0) score -= 20;
  if (!product.description || product.description.length < 80) score -= 15;
  if (!product.source_status || product.source_status === "closed") score -= 30;
  score -= issues.length * 15;
  return Math.max(0, Math.min(100, score));
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
