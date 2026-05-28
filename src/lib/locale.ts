import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  DEFAULT_TIMEZONE,
  LOCALE_COOKIE_NAME,
  TIMEZONE_COOKIE_NAME,
} from "@/config/app";

export async function getLocale(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(LOCALE_COOKIE_NAME)?.value || DEFAULT_LOCALE;
}

/**
 * IANA timezone for the current user, set client-side via the `tz` cookie
 * (see TimezoneSync). Validated because the value is client-controlled; an
 * unknown zone would otherwise throw inside Intl on the server.
 */
export async function getTimeZone(): Promise<string> {
  const cookieStore = await cookies();
  const tz = cookieStore.get(TIMEZONE_COOKIE_NAME)?.value;
  return tz && isValidTimeZone(tz) ? tz : DEFAULT_TIMEZONE;
}

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
