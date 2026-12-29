import { z } from "zod";
import type { Enums, Tables } from "@/integrations/supabase/types";
export type Role = Enums<"app_role">;
export type Listing = Tables<"listings">;
export const homeFor = (role: Role) =>
  role === "admin" ? "/admin" : role === "owner" ? "/owner" : "/search";
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
export const today = () => new Date().toISOString().slice(0, 10);
export const dates = z
  .object({
    start: z.iso.date(),
    end: z.iso.date(),
    units: z.number().int().min(1).max(100000),
  })
  .refine((d) => d.start >= today(), "Start date cannot be in the past")
  .refine((d) => d.end >= d.start, "End date must be on or after start date")
  .refine(
    (d) => (Date.parse(d.end) - Date.parse(d.start)) / 86400000 < 365,
    "Choose a duration of at most 365 days",
  );
export function cheapestPrice(days: number, day: number, week: number, month: number) {
  let best = Infinity;
  for (let m = 0; m <= Math.ceil(days / 30); m++)
    for (let w = 0; w <= Math.ceil(Math.max(days - m * 30, 0) / 7); w++)
      best = Math.min(best, m * month + w * week + Math.max(days - m * 30 - w * 7, 0) * day);
  return days > 0 ? best : 0;
}
export function canCancel(status: string, start: string, now = today()) {
  return ["requested", "approved"].includes(status) && start > now;
}
export const meta = (
  title: string,
  description = "Spare space for faster deliveries. Find and book local storage in Bengaluru.",
) => ({
  meta: [
    { title: `${title} · SpareBay` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · SpareBay` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
export const listingSchema = z.object({
  id: z.string().uuid().optional(),
  store_name: z.string().trim().min(3).max(120),
  address: z.string().trim().min(5).max(500),
  neighbourhood: z.string().trim().max(120),
  description: z.string().trim().max(2000),
  capacity_units: z.number().int().min(1).max(100000),
  price_day: z.number().positive().max(100000),
  price_week: z.number().positive().max(1000000),
  price_month: z.number().positive().max(10000000),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
