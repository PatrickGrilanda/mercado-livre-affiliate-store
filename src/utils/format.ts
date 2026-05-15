export function formatMoney(value: number | null | undefined, currency = "BRL") {
  if (value == null) {
    return "Preço indisponível";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(value);
}

export function formatDelivery(min?: number | null, max?: number | null) {
  if (!min && !max) {
    return "Entrega a confirmar";
  }
  if (min && max && min !== max) {
    return `${min}-${max} dias`;
  }
  return `${min ?? max} dias`;
}

export function formatDate(value?: string | null) {
  if (!value) {
    return "Nunca";
  }
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function productImage(product: {
  thumbnail_url?: string | null;
  product_images?: Array<{ url: string }>;
}) {
  return product.product_images?.[0]?.url ?? product.thumbnail_url ?? "/icons/icon.svg";
}
