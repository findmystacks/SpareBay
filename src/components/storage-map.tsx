import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { MapPin } from "lucide-react";

export default function StorageMap({
  rows,
  onSearch,
}: {
  rows: { id: string; lat: number; lng: number; store_name: string; free_units: number }[];
  onSearch: (lat: number, lng: number) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const token = import.meta.env["VITE_MAPBOX_PUBLIC_TOKEN"];
  useEffect(() => {
    if (!token || !container.current) return;
    let disposed = false;
    void import("mapbox-gl")
      .then(({ default: mb }) => {
        if (disposed || !container.current) return;
        const m = new mb.Map({
          container: container.current,
          accessToken: token,
          style: "mapbox://styles/mapbox/light-v11",
          center: [77.62, 12.96],
          zoom: 11,
        });
        map.current = m;
        m.addControl(new mb.NavigationControl(), "bottom-right");
        m.on("load", () => {
          if (!disposed) {
            setReady(true);
            setError("");
          }
        });
        m.on("error", () => {
          if (!disposed) {
            setError(
              "Mapbox could not load. Check the public token and its allowed website addresses.",
            );
          }
        });
      })
      .catch(() => {
        if (!disposed) setError("The map could not start. Please reload and try again.");
      });
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
      setReady(false);
    };
  }, [token]);
  useEffect(() => {
    if (!ready) return;
    let disposed = false;
    const markers: import("mapbox-gl").Marker[] = [];
    void import("mapbox-gl").then(({ default: mb }) => {
      const m = map.current;
      if (disposed || !m) return;
      const bounds = new mb.LngLatBounds();
      for (const row of rows) {
        const content = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = row.store_name;
        const info = document.createElement("p");
        info.textContent = `${row.free_units} units available`;
        content.append(title, info);
        const marker = new mb.Marker({ color: "#CC4A29" })
          .setLngLat([row.lng, row.lat])
          .setPopup(new mb.Popup().setDOMContent(content))
          .addTo(m);
        marker.getElement().setAttribute("aria-label", `Show ${row.store_name}`);
        markers.push(marker);
        bounds.extend([row.lng, row.lat]);
      }
      if (rows.length) m.fitBounds(bounds, { padding: 65, maxZoom: 14, duration: 0 });
    });
    return () => {
      disposed = true;
      markers.forEach((marker) => marker.remove());
    };
  }, [rows, ready]);
  return (
    <div className="map-shell">
      {!token ? (
        <div className="map-message" role="status">
          <MapPin size={42} strokeWidth={1.3} />
          <h3>Your neighbourhood map is almost ready</h3>
          <p>
            The Mapbox public token is unavailable. Set VITE_MAPBOX_PUBLIC_TOKEN to explore the map.
            You can still browse spaces centred on Bengaluru.
          </p>
        </div>
      ) : (
        <>
          <div
            className="map"
            ref={container}
            aria-label="Storage spaces map"
            data-testid="storage-map"
            data-ready={ready}
          />
          {!ready && !error && <p role="status">Loading neighbourhood map…</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
      <button
        className="btn coral map-search-button"
        onClick={() => {
          const c = map.current?.getCenter();
          onSearch(c?.lat ?? 12.96, c?.lng ?? 77.62);
        }}
      >
        Search this area
      </button>
    </div>
  );
}
