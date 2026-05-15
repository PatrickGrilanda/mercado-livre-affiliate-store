export type MercadoLivreItem = {
  id: string;
  title: string;
  price: number | null;
  original_price?: number | null;
  currency_id?: string;
  available_quantity?: number | null;
  sold_quantity?: number | null;
  condition?: string;
  permalink?: string;
  thumbnail?: string;
  pictures?: Array<{ url?: string; secure_url?: string }>;
  status?: string;
  shipping?: {
    free_shipping?: boolean;
    logistic_type?: string;
    tags?: string[];
  };
  attributes?: Array<{
    id?: string;
    name?: string;
    value_name?: string;
  }>;
  category_id?: string;
};

export type NormalizedProduct = {
  source_product_id: string;
  title: string;
  description: string | null;
  price: number | null;
  original_price: number | null;
  currency: string;
  thumbnail_url: string | null;
  source_url: string;
  permalink: string | null;
  is_full: boolean;
  delivery_days_min: number | null;
  delivery_days_max: number | null;
  available_quantity: number | null;
  sold_quantity: number | null;
  source_status: string | null;
  source_category_id: string | null;
  metadata: Record<string, unknown>;
  images: Array<{ url: string; alt?: string }>;
  specs: Array<{ name: string; value: string; source_key?: string }>;
};

type SearchOptions = {
  siteCode: string;
  query: string;
  limit: number;
  minPrice?: number | null;
  maxPrice?: number | null;
  categoryId?: string | null;
};

const API_BASE = "https://api.mercadolibre.com";

export function parseMercadoLivreItemId(value: string) {
  const decoded = decodeURIComponent(value);
  const match = decoded.match(/\b(MLB-?\d{6,})\b/i);
  return match?.[1]?.replace("-", "").toUpperCase() ?? null;
}

export function normalizeMercadoLivreUrl(urlOrId: string) {
  const itemId = parseMercadoLivreItemId(urlOrId);
  if (!itemId) {
    throw new Error("Mercado Livre item id not found in URL");
  }
  return {
    itemId,
    sourceUrl: urlOrId.startsWith("http")
      ? urlOrId
      : `https://www.mercadolivre.com.br/p/${itemId}`,
  };
}

export async function fetchMercadoLivreItem(itemId: string) {
  const [itemResponse, descriptionResponse] = await Promise.all([
    fetchJson<MercadoLivreItem>(`${API_BASE}/items/${itemId}`),
    fetchJson<{ plain_text?: string }>(`${API_BASE}/items/${itemId}/description`).catch(() => ({
      plain_text: "",
    })),
  ]);

  const htmlDelivery = await scrapeDeliveryWindow(itemResponse.permalink ?? "");
  return normalizeItem(itemResponse, descriptionResponse.plain_text ?? "", htmlDelivery);
}

export async function searchMercadoLivreProducts(options: SearchOptions) {
  const params = new URLSearchParams({
    q: options.query,
    limit: String(options.limit),
  });
  if (options.minPrice != null || options.maxPrice != null) {
    const min = options.minPrice ?? 0;
    const max = options.maxPrice ?? "*";
    params.set("price", `${min}-${max}`);
  }

  const url = options.categoryId
    ? `${API_BASE}/sites/${options.siteCode}/search?category=${encodeURIComponent(options.categoryId)}&${params}`
    : `${API_BASE}/sites/${options.siteCode}/search?${params}`;

  const response = await fetchJson<{ results?: MercadoLivreItem[] }>(url);
  return response.results ?? [];
}

export async function scrapeMercadoLivreProductPage(url: string) {
  const html = await fetchText(url);
  const itemId = parseMercadoLivreItemId(html) ?? parseMercadoLivreItemId(url);
  if (!itemId) {
    throw new Error("Unable to extract Mercado Livre item id from page");
  }

  const title = extractMeta(html, "og:title") ?? extractTag(html, "title") ?? itemId;
  const image = extractMeta(html, "og:image");
  const description = extractMeta(html, "og:description");
  const price = extractNumber(html.match(/"price"\s*:\s*"?([0-9.]+)"?/i)?.[1]);
  const delivery = extractDeliveryWindow(html);

  return {
    source_product_id: itemId,
    title: cleanText(title),
    description: cleanText(description ?? ""),
    price,
    original_price: null,
    currency: "BRL",
    thumbnail_url: image,
    source_url: url,
    permalink: url,
    is_full: /full|fulfillment/i.test(html),
    delivery_days_min: delivery.min,
    delivery_days_max: delivery.max,
    available_quantity: null,
    sold_quantity: null,
    source_status: "unknown",
    source_category_id: null,
    metadata: { importMode: "html_fallback" },
    images: image ? [{ url: image, alt: cleanText(title) }] : [],
    specs: [],
  } satisfies NormalizedProduct;
}

export function normalizeItem(
  item: MercadoLivreItem,
  description: string,
  delivery: { min: number | null; max: number | null } = { min: null, max: null },
) {
  const pictures = item.pictures
    ?.map((picture) => picture.secure_url ?? picture.url)
    .filter((url): url is string => Boolean(url)) ?? [];

  const specs = item.attributes
    ?.filter((attribute) => attribute.name && attribute.value_name)
    .map((attribute) => ({
      name: attribute.name ?? "",
      value: attribute.value_name ?? "",
      source_key: attribute.id,
    })) ?? [];

  const isFull =
    item.shipping?.logistic_type === "fulfillment" ||
    item.shipping?.tags?.some((tag) => /fulfillment|fulfillment_delayed|self_service_in/i.test(tag)) ||
    false;

  return {
    source_product_id: item.id,
    title: item.title,
    description: description || null,
    price: item.price ?? null,
    original_price: item.original_price ?? null,
    currency: item.currency_id ?? "BRL",
    thumbnail_url: item.thumbnail ?? pictures[0] ?? null,
    source_url: item.permalink ?? `https://www.mercadolivre.com.br/p/${item.id}`,
    permalink: item.permalink ?? null,
    is_full: isFull,
    delivery_days_min: delivery.min,
    delivery_days_max: delivery.max,
    available_quantity: item.available_quantity ?? null,
    sold_quantity: item.sold_quantity ?? null,
    source_status: item.status ?? null,
    source_category_id: item.category_id ?? null,
    metadata: {
      condition: item.condition,
      shipping: item.shipping,
    },
    images: pictures.map((url) => ({ url, alt: item.title })),
    specs,
  } satisfies NormalizedProduct;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "AffiliateStoreBot/1.0",
    },
  });
  if (!response.ok) {
    throw new Error(`Mercado Livre API failed (${response.status}) for ${url}`);
  }
  return response.json();
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "User-Agent": "AffiliateStoreBot/1.0",
    },
  });
  if (!response.ok) {
    throw new Error(`Page fetch failed (${response.status}) for ${url}`);
  }
  return response.text();
}

async function scrapeDeliveryWindow(url: string) {
  if (!url) {
    return { min: null, max: null };
  }
  try {
    const html = await fetchText(url);
    return extractDeliveryWindow(html);
  } catch {
    return { min: null, max: null };
  }
}

function extractDeliveryWindow(html: string) {
  const days = [...html.matchAll(/(?:chega|chegar[aá]|receba|entrega).{0,80}?(\d{1,2})\s+dias?/gi)]
    .map((match) => Number(match[1]))
    .filter((value) => Number.isFinite(value));

  if (days.length === 0) {
    return { min: null, max: null };
  }

  return {
    min: Math.min(...days),
    max: Math.max(...days),
  };
}

function extractMeta(html: string, property: string) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const propertyPattern = new RegExp(
    `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
    "i",
  );
  const contentPattern = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
    "i",
  );
  return propertyPattern.exec(html)?.[1] ?? contentPattern.exec(html)?.[1] ?? null;
}

function extractTag(html: string, tag: string) {
  return new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`, "i").exec(html)?.[1] ?? null;
}

function extractNumber(value?: string) {
  if (!value) {
    return null;
  }
  const number = Number(value.replace(/[^\d.]/g, ""));
  return Number.isFinite(number) ? number : null;
}

function cleanText(value: string) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
