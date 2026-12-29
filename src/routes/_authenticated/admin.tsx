import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { requireRole } from "@/lib/auth";
import { dashboardQuery } from "@/lib/sparebay.queries";
import { verify } from "@/lib/sparebay.functions";
import { meta, money, type Listing } from "@/lib/sparebay";
import { Page, Loading, Failure, Empty, Badge, ErrorText } from "@/components/shared";
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: () => requireRole("admin"),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  head: () => meta("A clearer view of the network"),
  pendingComponent: Loading,
  errorComponent: Failure,
  notFoundComponent: Empty,
  component: Admin,
});
function Verification({ listing: l }: { listing: Listing }) {
  const [reason, setReason] = useState("");
  const qc = useQueryClient();
  const call = useServerFn(verify);
  const mutation = useMutation({
    mutationFn: call,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sparebay"] }),
  });
  return (
    <div className="panel booking-card">
      <div className="row">
        <div>
          <h3>{l.store_name}</h3>
          <p className="muted">{l.address}</p>
        </div>
        {l.is_demo && <Badge>Demo listing</Badge>}
      </div>
      <p className="booking-details">
        {l.capacity_units} units · {money(l.price_day)} / unit / day
        <br />
        Coordinates: {l.lat}, {l.lng}
      </p>
      <div className="booking-actions">
        <button
          className="btn"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate({ data: { id: l.id, approve: true, reason: "" } })}
        >
          Verify listing
        </button>
        <input
          aria-label={`Rejection reason for ${l.store_name}`}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason for rejection"
        />
        <button
          className="btn outline"
          disabled={mutation.isPending || reason.trim().length < 3}
          onClick={() => mutation.mutate({ data: { id: l.id, approve: false, reason } })}
        >
          Reject listing
        </button>
      </div>
      <ErrorText error={mutation.error} />
    </div>
  );
}
function Admin() {
  const { data } = useSuspenseQuery(dashboardQuery());
  const raw = data.kpis;
  const k = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const pending = data.listings.filter((l) => l.verification === "pending");
  return (
    <Page
      eyebrow="SPAREBAY ADMINISTRATION"
      title="A clearer view of the network."
      description="Monitor local storage activity and make sure every space is ready for business."
    >
      <div className="stats">
        {[
          { label: "Listed warehouses", key: "listed", suffix: "" },
          { label: "Active bookings", key: "active_bookings", suffix: "" },
          { label: "Active booking rate", key: "active_rate", suffix: "%" },
          { label: "Average duration", key: "avg_duration", suffix: " days" },
          { label: "30-day utilisation", key: "utilisation_30d", suffix: "%" },
        ].map((s) => (
          <div className="panel stat" key={s.key}>
            <p>{s.label}</p>
            <strong>
              {String(k[s.key] ?? 0)}
              {s.suffix}
            </strong>
            <p>
              {s.key === "utilisation_30d"
                ? "Occupied unit-days / available unit-days"
                : s.key === "active_rate"
                  ? "Active / approved, active & completed"
                  : "Live network overview"}
            </p>
          </div>
        ))}
      </div>
      <section className="dashboard-section">
        <div className="section-toolbar">
          <h2>Spaces awaiting verification</h2>
          <Badge>{pending.length} pending</Badge>
        </div>
        {pending.length ? pending.map((l) => <Verification key={l.id} listing={l} />) : <Empty />}
      </section>
      <section className="dashboard-section">
        <h2>Network listings</h2>
        {data.listings.map((l) => (
          <div className="panel list-item" key={l.id}>
            <div>
              <h3>{l.store_name}</h3>
              <p className="muted">
                {l.neighbourhood} · {l.capacity_units} units · {money(l.price_day)} / unit / day
              </p>
            </div>
            <div>
              <Badge>{l.verification}</Badge> {l.is_demo && <Badge>Demo listing</Badge>}
            </div>
          </div>
        ))}
      </section>
    </Page>
  );
}
