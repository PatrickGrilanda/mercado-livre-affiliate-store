import { assertAdminOrScheduler } from "../_shared/auth.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { mercadoLivreEnv } from "../_shared/env.ts";
import { fetchMercadoLivreItem } from "../_shared/mercadoLivre.ts";
import { getMercadoLivreSource, upsertProduct } from "../_shared/productPersistence.ts";
import { createServiceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const supabase = createServiceClient();
    await assertAdminOrScheduler(req, supabase, { allowSchedulerSecret: true });
    const body = await req.json().catch(() => ({}));
    const env = mercadoLivreEnv();
    const source = await getMercadoLivreSource(supabase);

    let query = supabase
      .from("products")
      .select("id, source_product_id, status")
      .eq("source_id", source.id)
      .neq("status", "archived")
      .order("last_synced_at", { ascending: true, nullsFirst: true })
      .limit(Number(body.limit ?? 20));

    if (body.product_id) {
      query = supabase
        .from("products")
        .select("id, source_product_id, status")
        .eq("id", body.product_id)
        .limit(1);
    }

    const { data: products, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    const refreshed: string[] = [];
    const errors: Array<{ productId: string; error: string }> = [];
    for (const row of products ?? []) {
      try {
        const product = await fetchMercadoLivreItem(row.source_product_id);
        const isActiveInSource = product.source_status === "active";
        await upsertProduct(supabase, source, product, {
          activate: row.status === "active" && isActiveInSource,
          affiliateId: env.affiliateId,
          toolId: env.toolId,
          pattern: env.affiliatePattern,
        });

        if (!isActiveInSource) {
          await supabase
            .from("products")
            .update({
              status: "inactive",
              quality_status: "blocked",
              metadata: { sourceInactiveAt: new Date().toISOString() },
            })
            .eq("id", row.id);
        }
        refreshed.push(row.id);
      } catch (refreshError) {
        errors.push({
          productId: row.id,
          error: refreshError instanceof Error ? refreshError.message : String(refreshError),
        });
      }
    }

    return jsonResponse({ refreshed, errors });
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
