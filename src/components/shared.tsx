import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowUpRight, Package, MapPin } from "lucide-react";
import { money } from "@/lib/sparebay";
export function Logo() {
  return (
    <span className="logo">
      <img src="/favicon.svg" alt="" width="35" height="35" />
      <span>
        Spare<b>Bay</b>
      </span>
    </span>
  );
}
export function Page({
  eyebrow,
  title,
  description,
  children,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="muted">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </main>
  );
}
export function Loading() {
  return (
    <main className="page">
      <div className="panel">Loading your storage spaces…</div>
    </main>
  );
}
export function Failure({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="page">
      <div className="panel">
        <h2>We couldn’t load this page</h2>
        <p role="alert">{error instanceof Error ? error.message : "Please try again."}</p>
        <button
          className="btn"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
export function Empty() {
  return (
    <div className="empty">
      <Package size={36} />
      <h3>Nothing here yet</h3>
      <p>New spaces and requests will appear here.</p>
    </div>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function ErrorText({ error }: { error: unknown }) {
  return error ? (
    <p className="error" role="alert">
      {error instanceof Error ? error.message : "Something went wrong. Please try again."}
    </p>
  ) : null;
}
export function ListingCard({
  listing,
  period,
}: {
  period?: { start: string; end: string };
  listing: {
    id: string;
    store_name: string;
    neighbourhood: string | null;
    price_day: number;
    capacity_units: number;
    is_demo: boolean;
    free_units?: number;
    distance_km?: number;
  };
}) {
  return (
    <Link
      className="listing-card"
      to="/listing/$id"
      params={{ id: listing.id }}
      search={period ?? {}}
    >
      <div className="listing-art">
        <Package size={42} strokeWidth={1.2} />
        {listing.is_demo && <Badge>Demo listing</Badge>}
      </div>
      <div className="listing-body">
        <div className="row">
          <p className="eyebrow">
            <MapPin size={12} />
            {listing.neighbourhood}
          </p>
          <ArrowUpRight size={18} />
        </div>
        <h3>{listing.store_name}</h3>
        <p className="muted">
          {listing.free_units ?? listing.capacity_units} units available
          {listing.distance_km !== undefined
            ? ` · ${Number(listing.distance_km).toFixed(1)} km away`
            : ""}
        </p>
        <div className="price">
          {money(listing.price_day)} <span>/ unit / day</span>
        </div>
      </div>
    </Link>
  );
}
