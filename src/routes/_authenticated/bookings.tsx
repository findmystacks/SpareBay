import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { requireRole } from "@/lib/auth";
import { dashboardQuery } from "@/lib/sparebay.queries";
import { meta } from "@/lib/sparebay";
import { Page, Loading, Failure, Empty } from "@/components/shared";
import { BookingCard } from "@/components/bookings";
export const Route = createFileRoute("/_authenticated/bookings")({
  beforeLoad: () => requireRole("business"),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  head: () => meta("Your bookings"),
  pendingComponent: Loading,
  errorComponent: Failure,
  notFoundComponent: Empty,
  component: Bookings,
});
function Bookings() {
  const { data } = useSuspenseQuery(dashboardQuery());
  return (
    <Page
      eyebrow="YOUR NEIGHBOURHOOD NETWORK"
      title="Your goods. Their next stop."
      description="Track requests, confirmed spaces and completed stays. Cancel requested or approved bookings before their start date."
      action={
        <Link className="btn coral" to="/search">
          Find another space
        </Link>
      }
    >
      <div className="notice">Demo mode · No real payments are collected.</div>
      {data.bookings.length ? (
        data.bookings.map((b) => <BookingCard key={b.id} booking={b} />)
      ) : (
        <Empty />
      )}
    </Page>
  );
}
