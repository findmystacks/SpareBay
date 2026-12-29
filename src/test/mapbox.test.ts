import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupAddress } from "@/lib/mapbox.server";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Mapbox address lookup", () => {
  it("keeps manual coordinates available when the token is missing", async () => {
    vi.stubEnv("MAPBOX_API_KEY", "");
    expect((await lookupAddress("MG Road Bengaluru")).error).toContain("manually");
  });

  it("maps provider longitude/latitude into editable coordinates", async () => {
    vi.stubEnv("MAPBOX_API_KEY", "test-only");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            features: [{ center: [77.62, 12.97], place_name: "MG Road, Bengaluru" }],
          }),
        ),
      ),
    );
    expect(await lookupAddress("MG Road Bengaluru")).toEqual({
      lat: 12.97,
      lng: 77.62,
      address: "MG Road, Bengaluru",
    });
  });

  it("shows an actionable error when an address is not found", async () => {
    vi.stubEnv("MAPBOX_API_KEY", "test-only");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ features: [] }))),
    );
    expect((await lookupAddress("Unknown address")).error).toContain("Address not found");
  });

  it("explains when the Mapbox token is unauthorized", async () => {
    vi.stubEnv("MAPBOX_API_KEY", "test-only");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    expect((await lookupAddress("MG Road Bengaluru")).error).toContain("Mapbox token");
    vi.restoreAllMocks();
  });

  it("falls back to manual entry on a network error", async () => {
    vi.stubEnv("MAPBOX_API_KEY", "test-only");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network error")));
    expect((await lookupAddress("MG Road Bengaluru")).error).toContain("unavailable");
  });
});
