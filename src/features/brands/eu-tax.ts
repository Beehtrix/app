// ISO-3166 alpha-2 codes for EU/EEA jurisdictions where a VAT/Tax ID is
// required on invoices. Brands outside this list can leave Tax ID blank.
export const EU_TAX_COUNTRY_CODES = new Set([
  // EU member states
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
]);

export function isEuTaxCountry(country: string | null | undefined): boolean {
  if (!country) return false;
  return EU_TAX_COUNTRY_CODES.has(country.toUpperCase());
}
