import { describe, expect, it } from "vitest";
import { cheapestPrice, canCancel, dates, homeFor } from "@/lib/sparebay";
describe("SpareBay rules", () => {
  it("selects the cheapest daily, weekly and 30-day mix", () => {
    expect(cheapestPrice(8, 12, 72, 264)).toBe(84);
    expect(cheapestPrice(30, 12, 72, 264)).toBe(264);
    expect(cheapestPrice(6, 14, 70, 308)).toBe(70);
  });
  it("allows requested or approved cancellation only before the start", () => {
    expect(canCancel("approved", "2026-12-20", "2026-12-17")).toBe(true);
    expect(canCancel("requested", "2026-12-17", "2026-12-17")).toBe(false);
    expect(canCancel("active", "2026-12-20", "2026-12-17")).toBe(false);
  });
  it("validates positive units and chronological dates", () => {
    expect(dates.safeParse({ start: "2099-01-02", end: "2099-01-01", units: 1 }).success).toBe(
      false,
    );
    expect(dates.safeParse({ start: "2099-01-01", end: "2099-01-02", units: 0 }).success).toBe(
      false,
    );
    expect(dates.safeParse({ start: "2099-01-01", end: "2099-01-02", units: 1 }).success).toBe(
      true,
    );
  });
  it("rejects invalid calendar dates", () => {
    expect(dates.safeParse({ start: "2099-02-30", end: "2099-03-01", units: 1 }).success).toBe(
      false,
    );
  });
  it("sends each role to its own home", () => {
    expect(homeFor("business")).toBe("/search");
    expect(homeFor("owner")).toBe("/owner");
    expect(homeFor("admin")).toBe("/admin");
  });
});
