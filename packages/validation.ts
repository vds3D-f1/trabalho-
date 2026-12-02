export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractMonetagMetaContent(metaTagHtml: string): string | null {
  if (!metaTagHtml) return null;
  const trimmed = metaTagHtml.trim();
  const nameMatch = /name\s*=\s*["']monetag["']/i.test(trimmed);
  const contentMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  if (nameMatch && contentMatch && contentMatch[1]) {
    return contentMatch[1].trim();
  }
  return null;
}

export function formatCurrencyBRLFromCents(cents: number, currency = 'BRL'): string {
  const value = (cents || 0) / 100;
  try {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}
