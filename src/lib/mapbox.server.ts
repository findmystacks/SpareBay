import { z } from "zod";

const resultSchema = z.object({
  features: z.array(
    z.object({
      center: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
      place_name: z.string(),
    }),
  ),
});

export async function lookupAddress(address: string) {
  const key = process.env["MAPBOX_API_KEY"];
  if (!key) {
    return { error: "Address lookup is unavailable. Enter latitude and longitude manually." };
  }
  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?country=in&proximity=77.62,12.96&limit=1&access_token=${encodeURIComponent(key)}`,
    );
    if (!response.ok) {
      // Do not log provider responses: they can contain credential-bearing URLs.
      console.error("Mapbox address lookup failed", response.status);
      if (response.status === 401 || response.status === 403) {
        return {
          error:
            "Address lookup needs a valid Mapbox token in MAPBOX_API_KEY. Enter coordinates manually for now.",
        };
      }
      return {
        error: "Mapbox could not look up this address. Try again or enter coordinates manually.",
      };
    }
    const parsed = resultSchema.safeParse(await response.json());
    const match = parsed.success ? parsed.data.features[0] : undefined;
    if (!match) {
      return {
        error: "Address not found. Try a fuller Bengaluru address or enter coordinates manually.",
      };
    }
    return { lat: match.center[1], lng: match.center[0], address: match.place_name };
  } catch {
    return { error: "Address lookup is unavailable. Try again or enter coordinates manually." };
  }
}
