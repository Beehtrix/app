import { countryTaxIdMap } from "@/consts";
import { getCountry } from "@/lib/countries";

export interface TaxIdTypeOption {
  /** Stripe tax id type code, e.g. "eu_vat", "us_ein". */
  code: string;
  /** Human label, e.g. "EU VAT". */
  label: string;
  /** ISO 3166-1 alpha-2 country codes this type is valid for. */
  countries: string[];
  /**
   * Display flag(s). For country-specific types this is the country flag;
   * for the EU-wide `eu_vat` it's the EU flag emoji.
   */
  flag: string;
}

const EU_FLAG = "🇪🇺";

function flagFor(code: string, countries: string[]): string {
  if (code === "eu_vat") return EU_FLAG;
  // Stripe tax id codes are prefixed with the ISO country code, e.g.
  // `us_ein`, `au_abn`. Fall back to the first country in the map otherwise.
  const prefix = code.split("_")[0]?.toUpperCase();
  return (
    getCountry(prefix ?? "")?.flag ?? getCountry(countries[0] ?? "")?.flag ?? ""
  );
}

const byCode = new Map<string, TaxIdTypeOption>();

for (const [country, codes] of countryTaxIdMap.entries()) {
  for (const code of codes) {
    const existing = byCode.get(code);
    if (existing) {
      if (!existing.countries.includes(country)) {
        existing.countries.push(country);
      }
      continue;
    }
    byCode.set(code, {
      code,
      label: code.replace(/_/g, " ").toUpperCase(),
      countries: [country],
      flag: "",
    });
  }
}

for (const option of byCode.values()) {
  option.flag = flagFor(option.code, option.countries);
}

export const TAX_ID_TYPES: TaxIdTypeOption[] = Array.from(byCode.values()).sort(
  (a, b) => a.code.localeCompare(b.code),
);

export function getTaxIdType(code: string): TaxIdTypeOption | undefined {
  return byCode.get(code);
}

export function getTaxIdTypesForCountry(country: string): TaxIdTypeOption[] {
  const codes = countryTaxIdMap.get(country) ?? [];
  return codes
    .map((c) => byCode.get(c))
    .filter((t): t is TaxIdTypeOption => Boolean(t));
}
