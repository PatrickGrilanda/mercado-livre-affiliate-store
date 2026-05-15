import { assertAdminOrScheduler } from "../_shared/auth.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { mercadoLivreEnv } from "../_shared/env.ts";
import {
  fetchMercadoLivreItem,
  normalizeMercadoLivreUrl,
  scrapeMercadoLivreProductPage,
} from "../_shared/mercadoLivre.ts";
import { getMercadoLivreSource, upsertProduct } from "../_shared/productPersistence.ts";
import { createServiceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const supabase = createServiceClient();
    await assertAdminOrScheduler(req, supabase);

    const body = await req.json().catch(() => ({}));
    const url = String(body.url ?? "").trim();
    if (!url) {
      return jsonResponse({ error: "url is required" }, { status: 400 });
    }

    const { itemId } = normalizeMercadoLivreUrl(url);
    const source = await getMercadoLivreSource(supabase);
    const env = mercadoLivreEnv();

    const run = await supabase
      .from("scrape_runs")
      .insert({
        source_id: source.id,
        run_type: "manual_import",
        status: "running",
        metadata: { url, itemId },
      })
      .select("id")
      .single();

    let product;
    try {
      product = await fetchMercadoLivreItem(itemId);
    } catch (apiError) {
      product = await scrapeMercadoLivreProductPage(url);
      product.metadata = {
        ...product.metadata,
        apiError: apiError instanceof Error ? apiError.message : String(apiError),
      };
    }

    const saved = await upsertProduct(supabase, source, product, {
      activate: Boolean(body.activate),
      affiliateId: env.affiliateId,
      toolId: env.toolId,
      pattern: env.affiliatePattern,
    });

    await supabase
      .from("scrape_runs")
      .update({
        status: "success",
        finished_at: new Date().toISOString(),
        items_found: 1,
        items_imported: 1,
      })
      .eq("id", run.data?.id);

    return jsonResponse({ product: saved });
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
