export function bnNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat("bn-BD", {
    maximumFractionDigits,
  }).format(value);
}

const UNIT_LABELS: Record<string, string> = {
  kg: "কেজি",
  liter: "লিটার",
  litre: "লিটার",
  piece: "পিস",
  pcs: "পিস",
  dozen: "ডজন",
};

export function getUnit(unit?: string): string {
  if (!unit) return "কেজি";
  return UNIT_LABELS[unit.toLowerCase()] ?? unit;
}

export function getSafeCallbackUrl(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return "/";
  }

  try {
    const base = "http://localhost";
    const parsed = new URL(raw, base);
    if (parsed.origin !== base) {
      return "/";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export function isHttpImageUrl(value?: string): boolean {
  return !!value && /^https?:\/\//i.test(value.trim());
}
