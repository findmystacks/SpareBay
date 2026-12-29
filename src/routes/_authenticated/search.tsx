import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { searchQuery } from "@/lib/sparebay.queries";
import { today, meta, dates } from "@/lib/sparebay";
import { Page, Loading, Failure, Empty, ListingCard, ErrorText } from "@/components/shared";
const Map = lazy(() => import("@/components/storage-map"));
const schema = z.object({
  lat: z.number().default(12.96).catch(12.96),
  lng: z.number().default(77.62).catch(77.62),
  radius: z.number().default(15).catch(15),
  max: z.number().default(100).catch(100),
  units: z.number().default(1).catch(1),
  start: z.string().optional(),
  end: z.string().optional(),
});
function normalized(s: z.output<typeof schema>) {
  const start = s.start && s.start >= today() ? s.start : today();
  return {
    ...s,
    start,
    end: s.end && s.end >= start ? s.end : start,
    lat: Math.min(90, Math.max(-90, s.lat)),
    lng: Math.min(180, Math.max(-180, s.lng)),
    radius: Math.min(100, Math.max(0.5, s.radius)),
    max: Math.max(1, s.max),
    units: Math.max(1, Math.floor(s.units)),
  };
}
export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: schema,
  loaderDeps: ({ search }) => normalized(search),
  beforeLoad: () => requireRole("business"),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(searchQuery(deps)),
  head: () => meta("Find your next storage space"),
  pendingComponent: Loading,
  errorComponent: Failure,
  notFoundComponent: Empty,
  component: Search,
});
function Search() {
  const s = normalized(Route.useSearch());
  const nav = Route.useNavigate();
  const { data } = useSuspenseQuery(searchQuery(s));
  const [error, setError] = useState<unknown>(null);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next = {
      ...s,
      radius: Number(f.get("radius")),
      units: Number(f.get("units")),
      max: Number(f.get("max")),
      start: String(f.get("start")),
      end: String(f.get("end")),
    };
    const check = dates.safeParse(next);
    if (!check.success) {
      setError(Error(check.error.issues[0]?.message ?? "Check your filters"));
      return;
    }
    if (next.radius < 0.5 || next.radius > 100 || next.max <= 0) {
      setError(Error("Choose a radius from 0.5 to 100 km and a positive price"));
      return;
    }
    setError(null);
    void nav({ to: ".", search: next });
  }
  return (
    <Page
      eyebrow="A LITTLE CLOSER TO YOUR CUSTOMERS"
      title="Find your next storage space."
      description="Explore verified neighbourhood spaces in Bengaluru. Book only what you need."
    >
      <form key={JSON.stringify(s)} className="panel filters" onSubmit={submit}>
        <label>
          Radius (km)
          <input
            name="radius"
            type="number"
            step="0.5"
            min="0.5"
            max="100"
            defaultValue={s.radius}
          />
        </label>
        <label>
          Units needed
          <input name="units" type="number" min="1" max="100000" defaultValue={s.units} />
        </label>
        <label>
          Start date
          <input name="start" type="date" min={today()} defaultValue={s.start} />
        </label>
        <label>
          End date
          <input name="end" type="date" min={s.start} defaultValue={s.end} />
        </label>
        <label>
          Max ₹ / unit / day
          <input name="max" type="number" min="1" defaultValue={s.max} />
        </label>
        <button className="btn coral" >Apply Filters</button>
        <ErrorText error={error} />
      </form>
      <p className="result-count">
        {data.length} spaces nearby · Nearest first · Availability for {s.start} to {s.end}
      </p>
      <div className="search-layout">
        <div>
          {data.length ? (
            <div className="search-results">
              {data.map((l) => (
                <ListingCard key={l.id} listing={l} period={{ start: s.start, end: s.end }} />
              ))}
            </div>
          ) : (
            <Empty />
          )}
        </div>
        <ClientOnly fallback={<div className="map-shell">Loading map…</div>}>
          <Suspense fallback={<div className="map-shell">Loading map…</div>}>
            <Map
              rows={data}
              onSearch={(lat, lng) => void nav({ to: ".", search: { ...s, lat, lng } })}
            />
          </Suspense>
        </ClientOnly>
      </div>
    </Page>
  );
}
