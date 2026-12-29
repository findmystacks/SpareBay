import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { book } from "@/lib/sparebay.functions";
import { listingQuery } from "@/lib/sparebay.queries";
import { today, dates, money, cheapestPrice, meta } from "@/lib/sparebay";
import { Badge, Page, Loading, Failure, Empty, ErrorText } from "@/components/shared";
export const Route = createFileRoute("/_authenticated/listing/$id")({
  validateSearch: z.object({ start: z.string().optional(), end: z.string().optional() }),
  loaderDeps: ({ search }) => ({
    start: search.start ?? today(),
    end: search.end ?? search.start ?? today(),
  }),
  beforeLoad: () => requireRole("business"),
  loader: ({ context, params, deps }) => {
    if (!z.string().uuid().safeParse(params.id).success) throw notFound();
    return context.queryClient.ensureQueryData(listingQuery({ id: params.id, ...deps }));
  },
  head: () => meta("Book a neighbourhood storage bay"),
  pendingComponent: Loading,
  errorComponent: Failure,
  notFoundComponent: Empty,
  component: Detail,
});
function Detail() {
  const { id } = Route.useParams();
  const s = Route.useSearch();
  const nav = Route.useNavigate();
  const start = s.start ?? today(),
    end = s.end ?? start;
  const {
    data: { listing: l, free },
  } = useSuspenseQuery(listingQuery({ id, start, end }));
  const [units, setUnits] = useState(1);
  const [draftStart, setDraftStart] = useState(start);
  const [draftEnd, setDraftEnd] = useState(end);
  const datesChanged = draftStart !== start || draftEnd !== end;
  const [validation, setValidation] = useState<unknown>(null);
  const qc = useQueryClient();
  const call = useServerFn(book);
  const mutation = useMutation({
    mutationFn: call,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["sparebay"] });
      await nav({ to: "/bookings" });
    },
  });
  const duration = Math.max(
    1,
    Math.floor((Date.parse(draftEnd) - Date.parse(draftStart)) / 86400000) + 1,
  );
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const checked = dates.safeParse({ units, start, end });
    if (!checked.success) {
      setValidation(Error(checked.error.issues[0]?.message));
      return;
    }
    setValidation(null);
    mutation.mutate({ data: { id, units, start, end, notes: String(f.get("notes") ?? "") } });
  }
  return (
    <Page
      eyebrow={l.neighbourhood ?? "BENGALURU"}
      title={l.store_name}
      description={l.address}
      action={
        <Link className="text-link" to="/search">
          ← Back to spaces
        </Link>
      }
    >
      <div className="detail-grid">
        <section className="panel">
          {l.is_demo && <Badge>Demo listing</Badge>}
          <h2>A little room for your next move.</h2>
          <p className="muted">
            {l.description ||
              "Flexible neighbourhood storage for your business. Coordinate access and goods handling with your shop owner after approval."}
          </p>
          <div className="stats" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 25 }}>
            <div>
              <strong>{free}</strong>
              <p>Units free for your dates</p>
            </div>
            <div>
              <strong>{l.capacity_units}</strong>
              <p>Total storage units</p>
            </div>
          </div>
          <h3>Simple, flexible pricing</h3>
          <p className="booking-details">
            Daily: {money(l.price_day)} · Weekly: {money(l.price_week)} · Monthly:{" "}
            {money(l.price_month)}
            <br />
            Per unit. Weekly = 7 days. Monthly = 30 days.
            <br />
            We calculate the cheapest combination for your stay.
          </p>
          <Badge>{l.verification}</Badge> <Badge>{l.availability}</Badge>
        </section>
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Make room for your goods.</h2>
          <form onSubmit={submit}>
            <div className="form-grid">
              <label>
                Start date
                <input
                  type="date"
                  min={today()}
                  value={draftStart}
                  onChange={(e) => {
                    setDraftStart(e.target.value);
                    if (e.target.value > draftEnd) setDraftEnd(e.target.value);
                  }}
                />
              </label>
              <label>
                End date
                <input
                  type="date"
                  min={draftStart}
                  value={draftEnd}
                  onChange={(e) => setDraftEnd(e.target.value)}
                />
              </label>
            </div>
            {datesChanged && (
              <button
                type="button"
                className="btn outline"
                style={{ marginBottom: 18 }}
                onClick={() => {
                  const check = dates.safeParse({ start: draftStart, end: draftEnd, units });
                  if (!check.success) {
                    setValidation(Error(check.error.issues[0]?.message));
                    return;
                  }
                  setValidation(null);
                  void nav({
                    to: ".",
                    params: { id },
                    search: { start: draftStart, end: draftEnd },
                  });
                }}
              >
                Check availability for these dates
              </button>
            )}
            <label>
              Storage units
              <input
                type="number"
                min="1"
                max={Math.max(1, free)}
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
              />
            </label>
            <label>
              Notes for the shop owner
              <textarea
                name="notes"
                maxLength={2000}
                placeholder="Tell the owner about your goods and access needs."
              />
            </label>
            <div className="notice">
              <b>
                {money(units * cheapestPrice(duration, l.price_day, l.price_week, l.price_month))}
              </b>{" "}
              total · {duration} days · {units} units
            </div>
            <ErrorText error={validation || mutation.error} />
            <button
              className="btn coral"
              disabled={
                datesChanged ||
                mutation.isPending ||
                units > free ||
                l.availability !== "open" ||
                l.verification !== "verified"
              }
            >
              {mutation.isPending ? "Sending request…" : "Request this space"}
            </button>
            <p className="muted" style={{ marginTop: 15 }}>
              Your owner confirms availability. No payment is taken. Unanswered requests expire
              after 3 days.
            </p>
          </form>
        </section>
      </div>
    </Page>
  );
}
