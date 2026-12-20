"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { PRESET_PLACES, searchPlaces, type PlaceOption } from "@/lib/places";
import { Icon } from "./icons";
import { Spinner } from "./spinner";

export function PlaceSearch({
  label,
  value,
  onSelect,
  placeholder = "Search a place in Pakistan…",
  hint,
  tone = "emerald",
  compact,
  id,
}: {
  label: string;
  value: PlaceOption | null;
  onSelect: (place: PlaceOption) => void;
  placeholder?: string;
  hint?: string;
  tone?: "emerald" | "rose";
  compact?: boolean;
  id?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [query, setQuery] = useState(value?.label ?? "");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PlaceOption[]>([]);
  const [source, setSource] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value?.label ?? "");
  }, [value?.label, value?.id]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2 || trimmed === value?.label) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const found = await searchPlaces(trimmed, controller.signal);
        setResults(found);
        setSource(found[0]?.source ?? null);
      } catch (cause) {
        if ((cause as Error).name !== "AbortError") {
          setResults([]);
          setError(cause instanceof Error ? cause.message : "Place search failed.");
        }
      } finally {
        setLoading(false);
      }
    }, 420);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open, value?.label]);

  const presets = PRESET_PLACES.filter(() =>
    query.trim().length > 0 && query.trim().length < 2 ? true : query.trim().length === 0,
  ).slice(0, 4);
  const localMatches = query.trim().length >= 2
    ? PRESET_PLACES.filter((place) => place.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 4)
    : [];
  const showPresets = (query.trim().length === 0 ? presets : localMatches).filter(
    (preset) => preset.id !== value?.id,
  );

  function choose(place: PlaceOption) {
    onSelect(place);
    setQuery(place.label);
    setOpen(false);
    setResults([]);
  }

  const dotTone = tone === "emerald" ? "text-emerald" : "text-rose";

  return (
    <div ref={wrapRef} className="relative">
      <label htmlFor={inputId} className="safar-label flex items-center gap-1.5">
        <Icon name="pin" className={cn("h-3.5 w-3.5", dotTone)} />
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
          className={cn("safar-field pr-10", compact && "py-2")}
          aria-expanded={open}
          aria-controls={`${inputId}-listbox`}
          role="combobox"
          aria-autocomplete="list"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-inkMuted">
          {loading ? <Spinner className="h-4 w-4" /> : <Icon name="search" className="h-4 w-4" />}
        </span>
      </div>
      {hint && !open && <p className="mt-1 text-xs text-inkMuted">{hint}</p>}

      {open && (
        <div
          id={`${inputId}-listbox`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-[900] mt-1.5 max-h-[310px] overflow-y-auto rounded-2xl border border-line bg-paper p-1.5 shadow-lift"
        >
          {showPresets.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">
                Punjab district centres
              </p>
              {showPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => choose(preset)}
                  className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-sand/80"
                >
                  <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-lg bg-emerald-soft text-emerald">
                    <Icon name="pin" className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{preset.label}</span>
                    <span className="block truncate text-xs text-inkMuted">{preset.detail}</span>
                  </span>
                </button>
              ))}
            </>
          )}

          {loading && results.length === 0 && (
            <div className="flex items-center gap-2 px-2.5 py-3 text-xs text-inkSoft">
              <Spinner className="h-3.5 w-3.5" /> Searching OpenStreetMap places in Pakistan…
            </div>
          )}
          {error && <p className="px-2.5 py-2 text-xs font-medium text-rose">{error}</p>}

          {results.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">
                {source === "synthetic-fallback" ? "Synthetic fallback matches (offline)" : "OpenStreetMap search results"}
              </p>
              {results.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  role="option"
                  aria-selected={value?.id === place.id}
                  onClick={() => choose(place)}
                  className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-sand/80"
                >
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-teal-soft text-teal">
                    <Icon name="compass" className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{place.label}</span>
                    <span className="block truncate text-xs text-inkMuted">{place.detail}</span>
                  </span>
                </button>
              ))}
            </>
          )}

          {!loading && !error && results.length === 0 && showPresets.length === 0 && query.trim().length >= 2 && (
            <p className="px-2.5 py-3 text-xs leading-relaxed text-inkSoft">
              No matches yet. Try a district name such as Lahore, Multan, or Sialkot, or a more specific landmark.
            </p>
          )}
          {!loading && query.trim().length < 2 && (
            <p className="px-2.5 pb-1.5 pt-2 text-[11px] leading-relaxed text-inkMuted">
              Type at least two characters, or pick a Punjab district centre above. Real place search uses OpenStreetMap;
              it is not a synthetic dataset.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
