"use client";

import dynamic from "next/dynamic";

export const MapView = dynamic(() => import("./map-canvas"), {
  ssr: false,
  loading: () => (
    <div className="jaali grid h-full min-h-[320px] w-full place-items-center rounded-tile bg-sand/70">
      <span className="rounded-pill border border-line bg-white/85 px-3 py-1.5 text-xs font-semibold text-inkSoft shadow-soft">
        Loading interactive map…
      </span>
    </div>
  ),
});

export type { MapLine, MapMarker, MapTone, MapViewProps } from "./types";
