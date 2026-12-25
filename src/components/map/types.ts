import type { ReactNode } from "react";

export type MapTone = "emerald" | "teal" | "marigold" | "rose" | "sky" | "leaf" | "ink" | "hollow";

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  glyph?: string;
  tone?: MapTone;
  kind?: "pin" | "dot" | "patrol";
  /** Distinguishes simulated patrol vehicle glyphs in the shared icon cache. */
  vehicle?: "bike" | "car" | "van";
  pulse?: boolean;
  popup?: {
    title: string;
    meta?: string;
    body?: ReactNode;
    note?: string;
  };
  tooltip?: string;
  zIndexOffset?: number;
};

export type MapLine = {
  id: string;
  positions: [number, number][];
  color?: string;
  weight?: number;
  opacity?: number;
  dashArray?: string;
  className?: string;
  interactive?: boolean;
};

export type MapViewProps = {
  center: [number, number];
  zoom?: number;
  bounds?: [[number, number], [number, number]] | null;
  boundsKey?: string;
  viewKey?: string;
  markers?: MapMarker[];
  lines?: MapLine[];
  className?: string;
  onMapClick?: (point: { lat: number; lng: number }) => void;
  onMarkerClick?: (id: string) => void;
  showZoomControls?: boolean;
  minZoom?: number;
  maxZoom?: number;
  attributionPrefix?: string;
};
