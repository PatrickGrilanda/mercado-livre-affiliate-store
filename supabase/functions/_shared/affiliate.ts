type AffiliateInput = {
  sourceUrl: string;
  itemId: string;
  affiliateId?: string | null;
  toolId?: string | null;
  pattern?: string | null;
};

export function buildAffiliateUrl(input: AffiliateInput) {
  const pattern = input.pattern?.trim();
  if (!pattern) {
    return {
      url: input.sourceUrl,
      isConfigured: false,
    };
  }

  const replacements: Record<string, string> = {
    url: input.sourceUrl,
    encodedUrl: encodeURIComponent(input.sourceUrl),
    itemId: input.itemId,
    affiliateId: input.affiliateId ?? "",
    toolId: input.toolId ?? "",
  };

  return {
    url: pattern.replace(/\{(url|encodedUrl|itemId|affiliateId|toolId)\}/g, (_, key) => {
      return replacements[key] ?? "";
    }),
    isConfigured: true,
  };
}
