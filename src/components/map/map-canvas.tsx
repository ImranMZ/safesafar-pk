"use client";

import { useCallback, useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { MapMarker, MapViewProps, MapTone } from "./types";

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILES_URL ??
  "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toneClass(tone: MapTone | undefined): string {
  return `ss-pin--${tone ?? "teal"}`;
}

function buildIcon(marker: MapMarker): L.DivIcon {
  const glyph = escapeHtml((marker.glyph ?? "•").slice(0, 3));
  if (marker.kind === "patrol") {
    const standby = marker.tone === "ink" || marker.tone === "hollow";
    return L.divIcon({
      className: "ss-marker",
      html: `<div class="ss-patrol ${standby ? "ss-patrol--standby" : ""}">${marker.pulse ? '<span class="ss-patrol-ring"></span>' : ""}<span style="position:relative">${glyph}</span></div>`,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
      popupAnchor: [0, -18],
    });
  }
  if (marker.kind === "dot") {
    return L.divIcon({
      className: "ss-marker",
      html: `<div class="ss-pin ss-pin--dot ${toneClass(marker.tone)} ${marker.pulse ? "ss-pin--pulse" : ""}"><span>${glyph}</span></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      popupAnchor: [0, -12],
    });
  }
  const hollow = marker.tone === "hollow";
  return L.divIcon({
    className: "ss-marker",
    html: `<div class="ss-pin ${hollow ? "ss-pin--hollow" : toneClass(marker.tone)} ${marker.pulse ? "ss-pin--pulse" : ""}"><span>${glyph}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 32],
    popupAnchor: [0, -30],
  });
}

function MapController({
  center,
  zoom,
  bounds,
  boundsKey,
  viewKey,
  onMapClick,
}: {
  center: [number, number];
  zoom: number;
  bounds?: [[number, number], [number, number]] | null;
  boundsKey?: string;
  viewKey?: string;
  onMapClick?: (point: { lat: number; lng: number }) => void;
}) {
  const map = useMap();

  useMapEvents({
    click(event) {
      onMapClick?.({ lat: Number(event.latlng.lat.toFixed(6)), lng: Number(event.latlng.lng.toFixed(6)) });
    },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (!viewKey) return;
    if (bounds) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14, animate: true });
    } else {
      map.flyTo(center, zoom, { duration: 0.8 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, boundsKey, map]);

  return null;
}

export default function MapCanvas({
  center,
  zoom = 11,
  bounds = null,
  boundsKey,
  viewKey,
  markers = [],
  lines = [],
  className = "h-[420px] w-full",
  onMapClick,
  onMarkerClick,
  showZoomControls = true,
  minZoom = 5,
  maxZoom = 18,
}: MapViewProps) {
  // Icons are cached across renders so that animated markers (whose positions update
  // frequently) keep the same icon instance and never restart their entrance animation.
  const iconCacheRef = useRef<Map<string, L.DivIcon>>(new Map());
  const iconFor = useCallback((marker: MapMarker): L.DivIcon => {
    const key = `${marker.kind ?? "pin"}|${marker.tone ?? "teal"}|${marker.glyph ?? "•"}|${marker.pulse ? 1 : 0}`;
    const cache = iconCacheRef.current;
    let icon = cache.get(key);
    if (!icon) {
      icon = buildIcon(marker);
      cache.set(key, icon);
    }
    return icon;
  }, []);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      minZoom={minZoom}
      maxZoom={maxZoom}
      scrollWheelZoom
      zoomControl={showZoomControls}
      className={className}
      attributionControl
    >
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} subdomains="abcd" maxZoom={20} />
      <MapController
        center={center}
        zoom={zoom}
        bounds={bounds}
        boundsKey={boundsKey}
        viewKey={viewKey}
        onMapClick={onMapClick}
      />
      {lines.map((line) => (
        <Polyline
          key={line.id}
          positions={line.positions}
          pathOptions={{
            color: line.color ?? "#0e4d3a",
            weight: line.weight ?? 5,
            opacity: line.opacity ?? 0.9,
            dashArray: line.dashArray,
            className: `route-line ${line.className ?? ""}`,
            interactive: line.interactive ?? false,
            lineCap: "round",
            lineJoin: "round",
          }}
        />
      ))}
      {markers.map((marker) => {
        return (
          <Marker
            key={marker.id}
            position={[marker.lat, marker.lng]}
            icon={iconFor(marker)}
            zIndexOffset={marker.zIndexOffset ?? 0}
            eventHandlers={
              onMarkerClick
                ? {
                    click: () => onMarkerClick(marker.id),
                  }
                : undefined
            }
          >
            {marker.popup && (
              <Popup>
                <div>
                  <div className="ss-popup-meta">{marker.popup.meta ?? "Synthetic record"}</div>
                  <div className="ss-popup-title">{marker.popup.title}</div>
                  {marker.popup.body && <div className="mt-1 text-inkSoft">{marker.popup.body}</div>}
                  <div className="ss-popup-note">
                    {marker.popup.note ?? "Synthetic demonstration point — not a real location."}
                  </div>
                </div>
              </Popup>
            )}
          </Marker>
        );
      })}
    </MapContainer>
  );
}
