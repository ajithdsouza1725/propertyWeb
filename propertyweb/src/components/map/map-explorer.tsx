"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap, LayerGroup, Marker } from "leaflet";
import { apiFetch, mediaAbsoluteUrl } from "@/lib/api";
import { formatCompactINR } from "@/lib/format";

/** Map background. Override with NEXT_PUBLIC_MAP_TILE_URL (e.g. a MapTiler or Mapbox raster URL with key). */
const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim() || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION?.trim() ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export type MapPin = {
  id: number;
  slug: string;
  title: string;
  price: number | null;
  purpose: string;
  lat: number;
  lng: number;
  bedrooms: number | null;
  locality: string | null;
  propertyType: string;
  thumbUrl: string | null;
};

type TypeOption = { slug: string; name: string };

const PURPOSES = [
  { key: "", label: "All" },
  { key: "buy", label: "Buy" },
  { key: "rent", label: "Rent" },
] as const;

// Mangalore city centre.
const CENTER: [number, number] = [12.8914, 74.8559];

function priceLabel(p: MapPin) {
  if (p.price == null) return "On request";
  return p.purpose === "rent" ? `${formatCompactINR(p.price)}/mo` : formatCompactINR(p.price);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

type LeafletModule = typeof import("leaflet");

/** Pins closer than this many screen pixels (same grid cell) are merged into one cluster bubble. */
const CLUSTER_CELL_PX = 64;
/** From this zoom on, every pin is drawn on its own. */
const CLUSTER_OFF_ZOOM = 17;

/** Groups pins by screen-pixel grid cell at the given zoom (no clustering at CLUSTER_OFF_ZOOM+). */
function clusterPins(map: LeafletMap, pins: MapPin[], zoom: number): MapPin[][] {
  if (zoom >= CLUSTER_OFF_ZOOM) return pins.map((p) => [p]);
  const cells = new Map<string, MapPin[]>();
  for (const p of pins) {
    const pt = map.project([p.lat, p.lng], zoom);
    const k = `${Math.floor(pt.x / CLUSTER_CELL_PX)}:${Math.floor(pt.y / CLUSTER_CELL_PX)}`;
    const cell = cells.get(k);
    if (cell) cell.push(p);
    else cells.set(k, [p]);
  }
  return [...cells.values()];
}

/** Lowest zoom (from `from`) at which `p` is no longer merged with another pin. */
function unclusterZoom(map: LeafletMap, pins: MapPin[], p: MapPin, from: number): number {
  for (let z = from; z < CLUSTER_OFF_ZOOM; z++) {
    const groups = clusterPins(map, pins, z);
    if (groups.some((g) => g.length === 1 && g[0].id === p.id)) return z;
  }
  return CLUSTER_OFF_ZOOM;
}

function clusterIcon(L: LeafletModule, count: number) {
  const d = count < 10 ? 36 : count < 100 ? 42 : 50;
  return L.divIcon({
    className: "",
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:${d}px;height:${d}px;transform:translate(-50%,-50%);border-radius:9999px;background:var(--ink,#12110f);color:var(--ivory,#f6f1e8);border:2px solid var(--gold,#b8955a);box-shadow:0 0 0 4px rgb(184 149 90 / 0.25),0 2px 6px rgb(0 0 0 / 0.3);font-size:12px;font-weight:700;letter-spacing:0.02em;cursor:pointer">${count}</span>`,
    iconSize: undefined,
    iconAnchor: [0, 0],
  });
}

type DrawContext = {
  L: LeafletModule;
  map: LeafletMap;
  layer: LayerGroup;
  pins: MapPin[];
  markers: Map<number, Marker>;
  /** Signature of the last drawn clustering; redraw is skipped while it is unchanged. */
  sig: { current: string };
  /** Pin whose popup should open once it is drawn on its own (set by the list sidebar). */
  pendingPopup: { current: number | null };
  onPick: (id: number) => void;
};

/** Draw price pins and cluster bubbles for the current zoom. Panning keeps the same grid, so it is a no-op. */
function drawPins(ctx: DrawContext) {
  const { L, map, layer, pins, markers, sig, pendingPopup, onPick } = ctx;
  const zoom = map.getZoom();
  const groups = clusterPins(map, pins, zoom);
  const nextSig = `${zoom}|${groups.map((g) => g.map((p) => p.id).join(",")).join(";")}`;
  if (nextSig !== sig.current) {
    sig.current = nextSig;
    layer.clearLayers();
    markers.clear();
    for (const group of groups) {
      if (group.length > 1) {
        const bounds = L.latLngBounds(group.map((p) => [p.lat, p.lng] as [number, number]));
        L.marker(bounds.getCenter(), {
          icon: clusterIcon(L, group.length),
          title: `${group.length} homes here. Zoom in to see them`,
          riseOnHover: true,
        })
          .on("click", () => {
            const target = Math.min(map.getBoundsZoom(bounds.pad(0.3)), CLUSTER_OFF_ZOOM);
            // Same zoom (pins nearly on top of each other): step in at least two levels.
            const z = Math.max(target, Math.min(zoom + 2, CLUSTER_OFF_ZOOM));
            map.setView(bounds.getCenter(), z, { animate: true });
          })
          .addTo(layer);
        continue;
      }
      const p = group[0];
      const icon = L.divIcon({
        className: "",
        html: `<span class="map-pin">${escapeHtml(priceLabel(p))}</span>`,
        iconSize: undefined,
        iconAnchor: [0, 0],
      });
      const img = p.thumbUrl ? `<img src="${escapeHtml(mediaAbsoluteUrl(p.thumbUrl))}" alt="" class="map-pop-img"/>` : "";
      const marker = L.marker([p.lat, p.lng], { icon, title: p.title })
        .bindPopup(
          `<a href="/property/${encodeURIComponent(p.slug)}" class="map-pop">${img}<span class="map-pop-body"><strong>${escapeHtml(
            priceLabel(p),
          )}</strong><span>${escapeHtml(p.title)}</span><em>${escapeHtml(p.locality ?? "Mangalore")}</em></span></a>`,
          { closeButton: false, maxWidth: 260 },
        )
        .on("click", () => onPick(p.id))
        .addTo(layer);
      markers.set(p.id, marker);
    }
  }
  if (pendingPopup.current != null) {
    const m = markers.get(pendingPopup.current);
    if (m) {
      pendingPopup.current = null;
      m.openPopup();
    }
  }
}

export function MapExplorer({
  types,
  initialPurpose = "",
  initialType = "",
}: {
  types: TypeOption[];
  initialPurpose?: string;
  initialType?: string;
}) {
  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const markersRef = useRef<Map<number, Marker>>(new Map());
  // Clustering state lives in refs: it is recomputed from Leaflet events, not from React renders.
  const pinsRef = useRef<MapPin[]>([]);
  const sigRef = useRef("");
  const pendingPopupRef = useRef<number | null>(null);
  const [ready, setReady] = useState(false);

  const [purpose, setPurpose] = useState(initialPurpose);
  const [type, setType] = useState(initialType);
  const key = `${purpose}|${type}`;
  const [pins, setPins] = useState<MapPin[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== key;
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [tilesBlocked, setTilesBlocked] = useState(false);

  // Create the map once (Leaflet touches window, so it is imported on the client only).
  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !mapEl.current || mapRef.current) return;
      const map = L.map(mapEl.current, { scrollWheelZoom: true, zoomControl: true }).setView(CENTER, 12);
      const tiles = L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
      // Some office/hotel networks block map tile servers: say so instead of showing a blank grey map.
      let tileErrors = 0;
      let tileLoaded = false;
      tiles.on("tileload", () => {
        tileLoaded = true;
        setTilesBlocked(false);
      });
      tiles.on("tileerror", () => {
        tileErrors += 1;
        if (!tileLoaded && tileErrors >= 4) setTilesBlocked(true);
      });
      const layer = L.layerGroup().addTo(map);
      layerRef.current = layer;
      leafletRef.current = L;
      mapRef.current = map;
      // Re-cluster after every zoom or pan (a pan keeps the same grid, so drawPins skips it).
      map.on("zoomend moveend", () =>
        drawPins({
          L,
          map,
          layer,
          pins: pinsRef.current,
          markers: markersRef.current,
          sig: sigRef,
          pendingPopup: pendingPopupRef,
          onPick: setActive,
        }),
      );
      setReady(true);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams();
    if (purpose) params.set("purpose", purpose);
    if (type) params.set("type", type);
    apiFetch<MapPin[]>(`/api/public/map?${params}`)
      .then((r) => {
        if (!alive) return;
        setPins(r);
        setError(null);
      })
      .catch(() => alive && setError("Could not load the map listings. Please try again."))
      .finally(() => alive && setLoadedKey(key));
    return () => {
      alive = false;
    };
  }, [purpose, type, key]);

  // New data: fit the map to it and draw pins/clusters for the resulting zoom.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!ready || !L || !map || !layer) return;
    pinsRef.current = pins;
    sigRef.current = "";
    pendingPopupRef.current = null;
    if (pins.length) {
      map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])).pad(0.15), { maxZoom: 14 });
    }
    // fitBounds may not move the map (same view), so draw now; the moveend redraw is then a no-op.
    drawPins({ L, map, layer, pins, markers: markersRef.current, sig: sigRef, pendingPopup: pendingPopupRef, onPick: setActive });
  }, [pins, ready]);

  // List sidebar → map: zoom in until the pin stands on its own, then open its popup.
  function focus(p: MapPin) {
    setActive(p.id);
    const map = mapRef.current;
    if (!map) return;
    const zoom = unclusterZoom(map, pinsRef.current, p, Math.max(map.getZoom(), 14));
    const m = markersRef.current.get(p.id);
    if (zoom === map.getZoom() && m) {
      // Same zoom: clustering will not change, so the marker stays and its popup can open now.
      map.panTo([p.lat, p.lng], { animate: true });
      m.openPopup();
      return;
    }
    pendingPopupRef.current = p.id;
    map.setView([p.lat, p.lng], zoom, { animate: true });
  }

  const count = useMemo(() => (loading ? "Loading…" : `${pins.length} ${pins.length === 1 ? "home" : "homes"} on the map`), [loading, pins.length]);

  return (
    <div className="grid gap-0 border border-border lg:grid-cols-[380px_minmax(0,1fr)]">
      <aside className="order-2 flex max-h-[70vh] flex-col border-t border-border lg:order-1 lg:max-h-[calc(100dvh-12rem)] lg:border-r lg:border-t-0">
        <div className="space-y-4 border-b border-border p-5">
          <div className="flex gap-2" role="group" aria-label="Buy or rent">
            {PURPOSES.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => setPurpose(o.key)}
                aria-pressed={purpose === o.key}
                className={`flex-1 border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                  purpose === o.key ? "border-ink bg-ink text-ivory" : "border-border text-muted-foreground hover:border-gold"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Property type
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-2 h-10 w-full border border-border bg-background px-3 text-sm normal-case tracking-normal text-foreground"
            >
              <option value="">Any type</option>
              {types.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {count}
          </p>
        </div>
        {error && <p className="m-5 border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        <ul className="flex-1 overflow-y-auto">
          {!loading && pins.length === 0 && !error && (
            <li className="p-6 text-sm text-muted-foreground">
              No homes with a map location match. Try another filter, or{" "}
              <Link href="/listings" className="link-lux">
                browse all listings
              </Link>
              .
            </li>
          )}
          {pins.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => focus(p)}
                className={`flex w-full gap-3 border-b border-border p-4 text-left transition-colors hover:bg-card ${active === p.id ? "bg-card" : ""}`}
              >
                {p.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaAbsoluteUrl(p.thumbUrl)} alt="" loading="lazy" className="h-16 w-20 shrink-0 object-cover" />
                ) : (
                  <span className="h-16 w-20 shrink-0 bg-muted" />
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{priceLabel(p)}</span>
                  <span className="block truncate text-sm">{p.title}</span>
                  <span className="mt-0.5 block text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    {p.locality ?? "Mangalore"} · {p.propertyType}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="relative order-1 h-[55vh] lg:order-2 lg:h-[calc(100dvh-12rem)]">
        <div ref={mapEl} className="absolute inset-0 z-0" aria-label="Map of listings" role="region" />
        {tilesBlocked ? (
          <p
            role="status"
            className="absolute left-1/2 top-3 z-[400] w-[min(92%,26rem)] -translate-x-1/2 border border-border bg-background/95 px-3 py-2 text-center text-xs text-muted-foreground shadow-sm"
          >
            The map background could not load on this network. Pins and the list still work; try another connection to
            see streets.
          </p>
        ) : null}
        <p className="pointer-events-none absolute bottom-2 left-2 z-[400] bg-background/90 px-2 py-1 text-[10px] text-muted-foreground">
          Pins show the approximate area, not the exact address.
        </p>
      </div>
    </div>
  );
}
