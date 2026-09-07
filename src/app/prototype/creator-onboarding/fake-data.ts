import { COUNTRIES } from "@/config/countries";
import type { ChannelPlatform } from "@/generated/prisma/enums";

export const CREATOR_EMAIL = "sam@example.com";

const STRIPE_CONNECT_COUNTRY_CODES = new Set([
  "AE",
  "AT",
  "AU",
  "BE",
  "BG",
  "CA",
  "CH",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GB",
  "GI",
  "GR",
  "HK",
  "HR",
  "HU",
  "IE",
  "IT",
  "JP",
  "LI",
  "LT",
  "LU",
  "LV",
  "MT",
  "MX",
  "MY",
  "NL",
  "NO",
  "NZ",
  "PL",
  "PT",
  "RO",
  "SE",
  "SG",
  "SI",
  "SK",
  "TH",
  "US",
]);

export const STRIPE_COUNTRIES = COUNTRIES.filter((c) =>
  STRIPE_CONNECT_COUNTRY_CODES.has(c.code),
);

export interface Profile {
  creatorName: string;
  yourName: string;
  country: string;
}

export interface Channel {
  id: number;
  platform: ChannelPlatform;
  handle: string;
}

export type StripeState = "not_connected" | "pending" | "verified";

export type Stage = "invited" | "fresh" | "pending" | "verified";

export const EMPTY_PROFILE: Profile = {
  creatorName: "",
  yourName: "",
  country: "",
};

export const FILLED_PROFILE: Profile = {
  creatorName: "Sam Codes",
  yourName: "Sam Rivera",
  country: "NL",
};

export const FILLED_CHANNELS: Channel[] = [
  {
    id: 1,
    platform: "youtube",
    handle: "@samcodes",
  },
  { id: 2, platform: "substack", handle: "thesamletter" },
];

export function newChannel(id: number): Channel {
  return { id, platform: "youtube", handle: "" };
}

export function isProfileComplete(profile: Profile) {
  return (
    profile.creatorName.trim() !== "" &&
    profile.yourName.trim() !== "" &&
    profile.country !== ""
  );
}

export function hasChannel(channels: Channel[]) {
  return channels.some((c) => c.handle.trim() !== "");
}

export type WorkStatus = "pending" | "processing" | "paid";

export interface WorkRow {
  id: string;
  campaign: string;
  brand: string;
  deliverable: string;
  amountCents: number;
  status: WorkStatus;
  paidAt?: string;
  invoiceUrl?: string;
}

export const WORK_ROWS: WorkRow[] = [
  {
    id: "w1",
    campaign: "Q3 Launch",
    brand: "Acme",
    deliverable: "YouTube integration",
    amountCents: 150000,
    status: "paid",
    paidAt: "2026-08-12",
    invoiceUrl: "#invoice-w1",
  },
  {
    id: "w2",
    campaign: "Q3 Launch",
    brand: "Acme",
    deliverable: "Newsletter mention",
    amountCents: 40000,
    status: "processing",
  },
  {
    id: "w3",
    campaign: "Dev Tools Push",
    brand: "Foobar",
    deliverable: "Short video",
    amountCents: 80000,
    status: "pending",
  },
];

export const EARNINGS = { paidCents: 150000, inProgressCents: 120000 };

export const STATUS_HINTS: Record<WorkStatus, string> = {
  pending: "Not yet approved",
  processing: "Approved, payout on the way",
  paid: "Transfer done",
};
