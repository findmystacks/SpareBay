import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { geocodeAddress, saveListing } from "@/lib/sparebay.functions";
import { listingSchema, type Listing } from "@/lib/sparebay";
import { ErrorText } from "./shared";
export function ListingEditor({ listing, onClose }: { listing?: Listing; onClose: () => void }) {
  const qc = useQueryClient();
  const call = useServerFn(saveListing);
  const lookup = useServerFn(geocodeAddress);
  const [address, setAddress] = useState(listing?.address ?? "");
  const [lat, setLat] = useState(String(listing?.lat ?? ""));
  const [lng, setLng] = useState(String(listing?.lng ?? ""));
  const [locationMessage, setLocationMessage] = useState("");
  const geocoding = useMutation({
    mutationFn: (input: { data: { address: string } }) => lookup(input),
    onSuccess: (result, variables) => {
      if (variables.data.address !== address) return;
      if (result.error) {
        setLocationMessage(result.error);
      } else if (result.lat !== undefined && result.lng !== undefined) {
        setLat(String(result.lat));
        setLng(String(result.lng));
        setLocationMessage(`Coordinates found: ${result.address}. You can adjust them below.`);
      }
    },
  });
  const [error, setError] = useState<unknown>(null);
  const mutation = useMutation({
    mutationFn: call,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["sparebay"] });
      onClose();
    },
  });
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const values = {
      ...(listing ? { id: listing.id } : {}),
      store_name: String(f.get("store_name")),
      address: String(f.get("address")),
      neighbourhood: String(f.get("neighbourhood")),
      description: String(f.get("description")),
      capacity_units: Number(f.get("capacity_units")),
      price_day: Number(f.get("price_day")),
      price_week: Number(f.get("price_week")),
      price_month: Number(f.get("price_month")),
      lat: Number(f.get("lat")),
      lng: Number(f.get("lng")),
    };
    const check = listingSchema.safeParse(values);
    if (!check.success) {
      setError(Error(check.error.issues[0]?.message ?? "Please check your listing"));
      return;
    }
    setError(null);
    mutation.mutate({ data: check.data });
  }
  return (
    <section className="panel" aria-label="Listing editor">
      <div className="section-toolbar">
        <h2>{listing ? "Edit your space" : "Make your spare space count."}</h2>
        <button className="text-link" onClick={onClose}>
          Close editor
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            Store name
            <input
              name="store_name"
              required
              minLength={3}
              maxLength={120}
              defaultValue={listing?.store_name}
            />
          </label>
          <label>
            Neighbourhood
            <input
              name="neighbourhood"
              maxLength={120}
              defaultValue={listing?.neighbourhood ?? ""}
            />
          </label>
        </div>
        <label>
          Full address
          <input
            name="address"
            required
            minLength={5}
            maxLength={500}
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setLocationMessage("");
            }}
            onBlur={() => {
              if (address.trim().length >= 5 && address !== listing?.address)
                geocoding.mutate({ data: { address } });
            }}
          />
        </label>
        <button
          type="button"
          className="btn outline"
          disabled={geocoding.isPending || address.trim().length < 5}
          onClick={() => geocoding.mutate({ data: { address } })}
        >
          {geocoding.isPending ? "Finding coordinates…" : "Find address coordinates"}
        </button>
        <p className="notice" role="status">
          {locationMessage ||
            "Address lookup fills coordinates automatically. You can also enter or adjust them manually."}
        </p>
        <ErrorText error={geocoding.error} />
        <div className="form-grid">
          <label>
            Latitude
            <input
              type="number"
              step="any"
              name="lat"
              required
              min="-90"
              max="90"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
            />
          </label>
          <label>
            Longitude
            <input
              type="number"
              step="any"
              name="lng"
              required
              min="-180"
              max="180"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
            />
          </label>
          <label>
            Capacity (storage units)
            <input
              name="capacity_units"
              type="number"
              required
              min="1"
              max="100000"
              defaultValue={listing?.capacity_units}
            />
          </label>
          <label>
            Daily price ₹ / unit
            <input
              name="price_day"
              type="number"
              step="0.01"
              required
              min="0.01"
              max="100000"
              defaultValue={listing?.price_day}
            />
          </label>
          <label>
            Weekly price ₹ / unit
            <input
              name="price_week"
              type="number"
              step="0.01"
              required
              min="0.01"
              max="1000000"
              defaultValue={listing?.price_week}
            />
          </label>
          <label>
            Monthly price ₹ / unit
            <input
              name="price_month"
              type="number"
              step="0.01"
              required
              min="0.01"
              max="10000000"
              defaultValue={listing?.price_month}
            />
          </label>
        </div>
        <label>
          Description
          <textarea name="description" maxLength={2000} defaultValue={listing?.description ?? ""} />
        </label>
        <ErrorText error={error || mutation.error} />
        <button className="btn coral" disabled={mutation.isPending || geocoding.isPending}>
          {mutation.isPending ? "Saving…" : listing ? "Save changes" : "Submit for verification"}
        </button>
        <p className="muted" style={{ marginTop: 12 }}>
          New spaces are pending until an administrator verifies them.
        </p>
      </form>
    </section>
  );
}
