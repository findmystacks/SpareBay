import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dates, listingSchema } from "./sparebay";
export const dashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { data: roles, error: roleError } = await db
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError) throw Error(roleError.message);
    const role = roles?.[0]?.role;
    if (!role) throw Error("Your account has no role. Please sign in again.");
    const { error: syncError } = await db.rpc("sync_booking_statuses");
    if (syncError) throw Error(syncError.message);
    let listingRead = db.from("listings").select("*");
    let bookingRead = db.from("bookings").select("*, listings(store_name, neighbourhood)");
    if (role === "owner") listingRead = listingRead.eq("owner_id", context.userId);
    if (role === "business") bookingRead = bookingRead.eq("business_id", context.userId);
    const [listings, bookings, kpis] = await Promise.all([
      listingRead.order("created_at", { ascending: false }).order("id").limit(200),
      bookingRead.order("created_at", { ascending: false }).order("id").limit(200),
      role === "admin" ? db.rpc("admin_kpis") : Promise.resolve({ data: null, error: null }),
    ]);
    for (const r of [listings, bookings, kpis]) if (r.error) throw Error(r.error.message);
    return {
      role,
      userId: context.userId,
      listings: listings.data ?? [],
      bookings: bookings.data ?? [],
      kpis: kpis.data,
    };
  });
export const searchListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    dates
      .and(
        z.object({
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
          radius: z.number().min(0.5).max(100),
          max: z.number().positive(),
        }),
      )
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.rpc("search_listings", {
      p_lat: data.lat,
      p_lng: data.lng,
      p_radius_km: data.radius,
      p_max_price: data.max,
      p_units: data.units,
      p_start: data.start,
      p_end: data.end,
    });
    if (error) throw Error(error.message);
    return rows;
  });
export const getListing = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ id: z.string().uuid(), start: z.iso.date(), end: z.iso.date() })
      .refine((d) => d.end >= d.start, "End date must be on or after start date")
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from("listings").select("*").eq("id", data.id).single();
    if (r.error) throw Error("This listing is unavailable.");
    const free = await context.supabase.rpc("listing_free_units", {
      p_listing: data.id,
      p_start: data.start,
      p_end: data.end,
    });
    if (free.error) throw Error(free.error.message);
    return { listing: r.data, free: free.data };
  });
export const book = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    dates.and(z.object({ id: z.string().uuid(), notes: z.string().max(2000) })).parse(d),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("request_booking", {
      p_listing: data.id,
      p_units: data.units,
      p_start: data.start,
      p_end: data.end,
      p_notes: data.notes,
    });
    if (r.error) throw Error(r.error.message);
    return r.data;
  });
export const bookingAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        action: z.enum(["approve", "reject", "cancel", "collect", "unpaid", "paid", "refunded"]),
        reason: z.string().max(500).default(""),
      })
      .refine(
        (d) => d.action !== "reject" || d.reason.trim().length >= 3,
        "Give a reason (3 to 500 characters)",
      )
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const r =
      data.action === "approve" || data.action === "reject"
        ? await db.rpc("respond_booking", {
            p_booking: data.id,
            p_approve: data.action === "approve",
            p_reason: data.reason,
          })
        : data.action === "cancel"
          ? await db.rpc("cancel_booking", { p_booking: data.id })
          : data.action === "collect"
            ? await db.rpc("mark_collected", { p_booking: data.id })
            : await db.rpc("set_payment_status", { p_booking: data.id, p_status: data.action });
    if (r.error) throw Error(r.error.message);
    return true;
  });
export const verify = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ id: z.string().uuid(), approve: z.boolean(), reason: z.string().max(500) })
      .refine(
        (d) => d.approve || d.reason.trim().length >= 3,
        "Give a reason (3 to 500 characters)",
      )
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("verify_listing", {
      p_listing: data.id,
      p_approve: data.approve,
      p_reason: data.reason,
    });
    if (r.error) throw Error(r.error.message);
    return true;
  });
export const saveListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => listingSchema.parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (role.error || !role.data) throw Error("Store owners only");
    const { id, ...fields } = data;
    const r = id
      ? await context.supabase
          .from("listings")
          .update(fields)
          .eq("id", id)
          .eq("owner_id", context.userId)
          .select("id")
          .single()
      : await context.supabase
          .from("listings")
          .insert({ ...fields, owner_id: context.userId })
          .select("id")
          .single();
    if (r.error) throw Error(r.error.message);
    return r.data;
  });
export const pauseListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), paused: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("listings")
      .update({ availability: data.paused ? "paused" : "open" })
      .eq("id", data.id)
      .eq("owner_id", context.userId)
      .select("id")
      .single();
    if (r.error) throw Error(r.error.message);
    return true;
  });

export const geocodeAddress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ address: z.string().trim().min(5).max(500) }).parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (role.error || !role.data) throw Error("Store owners only");
    const { lookupAddress } = await import("./mapbox.server");
    return lookupAddress(data.address);
  });
