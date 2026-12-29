## SpareBay architecture
- Keep shared validated data functions in src/lib/sparebay.functions.ts and protected pages under the client-only _authenticated layout; Cloud RLS and existing SQL RPCs remain authoritative for roles, capacity and booking transitions.
- Load route data through TanStack Query and invalidate the sparebay query prefix after mutations so search, details and dashboards agree.
- Isolate Mapbox's browser import in the map component and use public browser configuration; private server credentials (`MAPBOX_API_KEY`) never enter browser bundles.
