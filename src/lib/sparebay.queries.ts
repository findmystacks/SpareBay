import { queryOptions } from "@tanstack/react-query";
import { dashboard, getListing, searchListings } from "./sparebay.functions";
export const dashboardQuery = () =>
  queryOptions({ queryKey: ["sparebay", "dashboard"], queryFn: () => dashboard(), staleTime: 0 });
export const searchQuery = (d: {
  start: string;
  end: string;
  units: number;
  lat: number;
  lng: number;
  radius: number;
  max: number;
}) =>
  queryOptions({ queryKey: ["sparebay", "search", d], queryFn: () => searchListings({ data: d }) });
export const listingQuery = (d: { id: string; start: string; end: string }) =>
  queryOptions({ queryKey: ["sparebay", "listing", d], queryFn: () => getListing({ data: d }) });
