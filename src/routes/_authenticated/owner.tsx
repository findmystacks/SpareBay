import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { requireRole } from "@/lib/auth";
import { dashboardQuery } from "@/lib/sparebay.queries";
import { pauseListing } from "@/lib/sparebay.functions";
import { meta, money, type Listing } from "@/lib/sparebay";
import { Page, Loading, Failure, Empty, Badge, ErrorText } from "@/components/shared";
import { BookingCard } from "@/components/bookings";
import { ListingEditor } from "@/components/listing-editor";
export const Route = createFileRoute("/_authenticated/owner")({
  beforeLoad: () => requireRole("owner"),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  head: () => meta("Your space. Your opportunity."),
  pendingComponent: Loading,
  errorComponent: Failure,
  notFoundComponent: Empty,
  component: Owner,
});
function Owner() {
  const { data } = useSuspenseQuery(dashboardQuery());
  const [editing, setEditing] = useState<Listing | null | false>(false);
  const qc = useQueryClient();
  const call = useServerFn(pauseListing);
  const mutation = useMutation({
    mutationFn: call,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sparebay"] }),
  });
  const listings = data.listings.filter((l) => l.owner_id === data.userId);
  const bookings = data.bookings.filter((b) => listings.some((l) => l.id === b.listing_id));
  return (
    <Page
      eyebrow="SPACE PARTNER DASHBOARD"
      title="Your space. Your opportunity."
      description="Keep your listings up to date and make room for local businesses."
      action={
        <button className="btn coral" onClick={() => setEditing(null)}>
          + Add storage space
        </button>
      }
    >
      <div className="notice">
        You decide which requests to accept. Pending spaces are hidden from search until verified.
        Payments are demo statuses only.
      </div>
      {editing !== false && (
        <ListingEditor
          {...(editing ? { listing: editing } : {})}
          onClose={() => setEditing(false)}
        />
      )}
      <section className="dashboard-section">
        <h2>My storage spaces</h2>
        <ErrorText error={mutation.error} />
        {listings.length ? (
          listings.map((l) => (
            <div className="panel list-item" key={l.id}>
              <div>
                <h3>{l.store_name}</h3>
                <p className="muted">
                  {l.neighbourhood} · {l.capacity_units} units · {money(l.price_day)} / unit / day
                </p>
                <div style={{ marginTop: 10 }}>
                  <Badge>{l.verification}</Badge> <Badge>{l.availability}</Badge>{" "}
                  {l.is_demo && <Badge>Demo listing</Badge>}
                </div>
                {l.rejection_reason && <p className="error">{l.rejection_reason}</p>}
              </div>
              <div className="list-actions">
                <button className="btn outline" onClick={() => setEditing(l)}>
                  Edit listing
                </button>
                <button
                  className="btn"
                  disabled={mutation.isPending}
                  onClick={() =>
                    mutation.mutate({ data: { id: l.id, paused: l.availability === "open" } })
                  }
                >
                  {l.availability === "open" ? "Pause" : "Reopen"}
                </button>
              </div>
            </div>
          ))
        ) : (
          <Empty />
        )}
      </section>
      <section className="dashboard-section">
        <h2>Booking requests & stays</h2>
        {bookings.length ? (
          bookings.map((b) => <BookingCard key={b.id} booking={b} owner />)
        ) : (
          <Empty />
        )}
      </section>
    </Page>
  );
}
