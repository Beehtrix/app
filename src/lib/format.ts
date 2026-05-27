import { getCurrencySymbol } from "@/config/currencies";

interface FormatDateOptions extends Intl.DateTimeFormatOptions {
  locale?: string;
}

export function formatDate(
  date: Date | string | number | undefined,
  opts: FormatDateOptions = {},
) {
  if (!date) return "";

  const { locale, ...dateOpts } = opts;

  try {
    return new Intl.DateTimeFormat(locale, {
      month: dateOpts.month ?? "short",
      day: dateOpts.day ?? "numeric",
      year: dateOpts.year ?? "numeric",
      ...dateOpts,
    }).format(new Date(date));
  } catch (_err) {
    return "";
  }
}

export function formatDateTime(
  date: Date | string | number | undefined,
  opts: FormatDateOptions = {},
) {
  if (!date) return "";

  const { locale, ...dateOpts } = opts;

  try {
    return new Intl.DateTimeFormat(locale, {
      month: dateOpts.month ?? "short",
      day: dateOpts.day ?? "numeric",
      year: dateOpts.year ?? "numeric",
      hour: dateOpts.hour ?? "2-digit",
      minute: dateOpts.minute ?? "2-digit",
      ...dateOpts,
    }).format(new Date(date));
  } catch (_err) {
    return "";
  }
}

export function formatCurrency(
  amountCents: number,
  currency = "EUR",
  locale?: string,
) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);
}

const moneyFormatterCache = new Map<string, Intl.NumberFormat>();

/**
 * Formats a major-unit amount (e.g. 12.5) as currency. Falls back to
 * `<symbol> 12.50` if the currency code is unknown to Intl.
 */
export function formatMoney(amount: number, currencyCode: string): string {
  try {
    let formatter = moneyFormatterCache.get(currencyCode);
    if (!formatter) {
      formatter = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currencyCode,
        maximumFractionDigits: 2,
      });
      moneyFormatterCache.set(currencyCode, formatter);
    }
    return formatter.format(amount);
  } catch {
    return `${getCurrencySymbol(currencyCode)} ${amount.toFixed(2)}`;
  }
}
