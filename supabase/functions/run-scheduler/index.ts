import { assertAdminOrScheduler } from "../_shared/auth.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { mercadoLivreEnv, numberEnv } from "../_shared/env.ts";
import { fetchMercadoLivreItem, searchMercadoLivreProducts } from "../_shared/mercadoLivre.ts";
import { getMercadoLivreSource, upsertProduct } from "../_shared/productPersistence.ts";
import { createServiceClient } from "../_shared/supabase.ts";

type SchedulerConfig = {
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
};

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const supabase = createServiceClient();
    await assertAdminOrScheduler(req, supabase, { allowSchedulerSecret: true });
    const body = await req.json().catch(() => ({}));
    const env = mercadoLivreEnv();
    const batchLimit = numberEnv("IMPORT_BATCH_LIMIT", 24);
    const source = await getMercadoLivreSource(supabase);

    let query = supabase
      .from("scheduler_configs")
      .select("*")
      .eq("is_active", true)
      .eq("source_id", source.id)
      .lte("next_run_at", new Date().toISOString())
      .order("next_run_at", { ascending: true })
      .limit(5);

    if (body.scheduler_id) {
      query = supabase
        .from("scheduler_configs")
        .select("*")
        .eq("id", body.scheduler_id)
        .eq("source_id", source.id)
        .limit(1);
    }

    const { data: schedulers, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    const summaries = [];
    for (const scheduler of (schedulers ?? []) as SchedulerConfig[]) {
      const run = await supabase
        .from("scrape_runs")
        .insert({
          scheduler_id: scheduler.id,
          source_id: scheduler.source_id,
          run_type: "scheduled_search",
          status: "running",
          metadata: { query: scheduler.query },
        })
        .select("id")
        .single();

      const imported: string[] = [];
      const errors: Array<{ itemId?: string; error: string }> = [];
      const maxItems = Math.min(scheduler.max_items, batchLimit);
      const results = await searchMercadoLivreProducts({
        siteCode: env.siteCode,
        query: scheduler.query,
        limit: maxItems,
        minPrice: scheduler.min_price,
        maxPrice: scheduler.max_price,
        categoryId: scheduler.source_category_id,
      });

      for (const result of results.slice(0, maxItems)) {
        try {
          await delay(env.rateLimitMs);
          const product = await fetchMercadoLivreItem(result.id);
          const saved = await upsertProduct(supabase, source, product, {
            activate: scheduler.auto_activate,
            affiliateId: env.affiliateId,
            toolId: env.toolId,
            pattern: env.affiliatePattern,
          });
          imported.push(saved.id);
        } catch (itemError) {
          errors.push({
            itemId: result.id,
            error: itemError instanceof Error ? itemError.message : String(itemError),
          });
        }
      }

      const nextRunAt = new Date(Date.now() + scheduler.interval_minutes * 60_000).toISOString();
      await supabase
        .from("scheduler_configs")
        .update({ last_run_at: new Date().toISOString(), next_run_at: nextRunAt })
        .eq("id", scheduler.id);

      await supabase
        .from("scrape_runs")
        .update({
          status: errors.length > 0 ? "partial" : "success",
          finished_at: new Date().toISOString(),
          items_found: results.length,
          items_imported: imported.length,
          errors,
        })
        .eq("id", run.data?.id);

      summaries.push({
        schedulerId: scheduler.id,
        found: results.length,
        imported: imported.length,
        errors,
      });
    }

    return jsonResponse({ schedulers: summaries });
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

function delay(ms: number) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}
