import { assertAdminOrScheduler } from "../_shared/auth.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { createServiceClient } from "../_shared/supabase.ts";

type ProductRow = {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  thumbnail_url: string | null;
  affiliate_url: string | null;
  source_url: string | null;
  status: string;
  source_status: string | null;
  last_synced_at: string | null;
};

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const supabase = createServiceClient();
    await assertAdminOrScheduler(req, supabase, { allowSchedulerSecret: true });
    const body = await req.json().catch(() => ({}));

    let query = supabase
      .from("products")
      .select("id, title, description, price, thumbnail_url, affiliate_url, source_url, status, source_status, last_synced_at")
      .neq("status", "archived")
      .limit(Number(body.limit ?? 100));

    if (body.product_id) {
      query = supabase
        .from("products")
        .select("id, title, description, price, thumbnail_url, affiliate_url, source_url, status, source_status, last_synced_at")
        .eq("id", body.product_id)
        .limit(1);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const results = [];
    for (const product of (data ?? []) as ProductRow[]) {
      const issues = collectIssues(product);
      const score = Math.max(0, 100 - issues.length * 18);
      const status = score >= 82 ? "approved" : score >= 46 ? "warning" : "blocked";

      await supabase.from("quality_checks").insert({
        product_id: product.id,
        status,
        score,
        issues,
      });

      await supabase
        .from("products")
        .update({
          quality_status: status,
          quality_score: score,
          status: status === "blocked" && product.status === "active" ? "inactive" : product.status,
        })
        .eq("id", product.id);

      results.push({ productId: product.id, status, score, issues });
    }

    return jsonResponse({ results });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    return jsonResponse(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
});

function collectIssues(product: ProductRow) {
  const issues: string[] = [];
  if (!product.price || product.price <= 0) issues.push("missing_price");
  if (!product.thumbnail_url) issues.push("missing_image");
  if (!product.affiliate_url || product.affiliate_url === product.source_url) {
    issues.push("affiliate_url_not_configured");
  }
  if (!product.description || product.description.length < 80) issues.push("weak_description");
  if (product.source_status && product.source_status !== "active") issues.push("source_not_active");
  if (product.last_synced_at) {
    const ageDays = (Date.now() - new Date(product.last_synced_at).getTime()) / 86_400_000;
    if (ageDays > 7) issues.push("stale_product_data");
  } else {
    issues.push("never_synced");
  }
  return issues;
}
