# SpareBay

- Landing, shared navigation, auth, search, listing detail, and business bookings
- Owner dashboard route: editor, pause/reopen, booking controls
- Admin panel route: KPI cards and verification controls
- Verify owner/admin redirects and all cross-role blocks in browser
- Test owner add listing, approve, all payment statuses, pause/reopen in browser
- Test business search/request and admin pending-listing verification in browser
- Remove unused template components and dead code; format readable source
- Update README with checks and remaining limitations
- Link Mapbox, render markers/popups, fit results and search by map centre
- Wire owner-only address lookup and editable coordinate fallback
- Browser-check owner rejection, active goods collection and admin rejection
- Remove only labelled verification data; preserve demo rows and pending listings
- Enable live address geocoding: set `MAPBOX_API_KEY` in the server environment
