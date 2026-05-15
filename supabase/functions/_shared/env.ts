export function requiredEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function numberEnv(name: string, fallback: number) {
  const raw = Deno.env.get(name);
  if (!raw) {
    return fallback;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

export function mercadoLivreEnv() {
  return {
    affiliateId: Deno.env.get("MERCADO_LIVRE_AFFILIATE_ID") ?? "",
    toolId: Deno.env.get("MERCADO_LIVRE_AFFILIATE_TOOL_ID") ?? "",
    affiliatePattern: Deno.env.get("MERCADO_LIVRE_AFFILIATE_URL_PATTERN") ?? "",
    siteCode: Deno.env.get("MERCADO_LIVRE_SITE_CODE") ?? "MLB",
    rateLimitMs: numberEnv("SCRAPER_RATE_LIMIT_MS", 1200),
  };
}
