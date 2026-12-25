"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { PRESET_PLACES, searchLocalPlaces, searchPlaces, type PlaceOption } from "@/lib/places";
import { Icon } from "./icons";
import { Spinner } from "./spinner";

const QUICK_CHIPS = ["LUMS", "FAST", "Universities", "Lahore", "Multan"];

function sourceLabel(place: PlaceOption): string {
  if (place.source === "public-reference") return "Reference";
  if (place.source === "synthetic-fallback" || place.source === "synthetic") return "Synthetic";
  if (place.source === "preset" || place.kind === "district") return "Preset";
  return "OSM";
}

function sourceClass(place: PlaceOption): string {
  if (place.source === "public-reference") return "bg-emerald-soft text-emerald";
  if (place.source === "synthetic-fallback" || place.source === "synthetic") return "bg-marigold-soft text-marigold-deep";
  if (place.source === "preset" || place.kind === "district") return "bg-sky-soft text-sky";
  return "bg-teal-soft text-teal";
}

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
  const [remoteResults, setRemoteResults] = useState<PlaceOption[]>([]);
  const [remoteSource, setRemoteSource] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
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
      setRemoteResults([]);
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
        setRemoteResults(found);
        setRemoteSource(found[0]?.source ?? null);
      } catch (cause) {
        if ((cause as Error).name !== "AbortError") {
          setRemoteResults([]);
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

  const localResults = useMemo(
    () => (query.trim().length >= 2 ? searchLocalPlaces(query.trim(), 6) : []),
    [query],
  );

  const presets = PRESET_PLACES.filter(() =>
    query.trim().length > 0 && query.trim().length < 2 ? true : query.trim().length === 0,
  ).slice(0, 4);
  const localDistricts = query.trim().length >= 2
    ? localResults.filter((place) => place.kind === "district").slice(0, 3)
    : [];
  const showPresets = (query.trim().length === 0 ? presets : localDistricts).filter(
    (preset) => preset.id !== value?.id,
  );
  const localMatches = localResults.filter((place) => place.kind !== "district" && place.id !== value?.id);
  const results = useMemo(() => {
    const seen = new Set<string>();
    return [...localMatches, ...remoteResults].filter((place) => {
      const key = `${place.id}|${place.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 8);
  }, [localMatches, remoteResults]);

  const options = useMemo(() => [...showPresets, ...results], [showPresets, results]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, open, results.length, showPresets.length]);

  function choose(place: PlaceOption) {
    onSelect(place);
    setQuery(place.label);
    setOpen(false);
    setActiveIndex(-1);
    setRemoteResults([]);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!open || options.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? options.length - 1 : index - 1));
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      choose(options[activeIndex]);
    }
  }

  const dotTone = tone === "emerald" ? "text-emerald" : "text-rose";
  const hasLocalReference = results.some((place) => place.source === "public-reference");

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
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={cn("safar-field pr-10", compact && "py-2")}
          aria-expanded={open}
          aria-controls={`${inputId}-listbox`}
          aria-activedescendant={activeIndex >= 0 ? `${inputId}-option-${activeIndex}` : undefined}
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
          className="absolute left-0 right-0 top-full z-[900] mt-1.5 max-h-[340px] overflow-y-auto rounded-2xl border border-line bg-paper p-1.5 shadow-lift"
        >
          {query.trim().length < 2 && (
            <div className="flex flex-wrap gap-1.5 px-2.5 pb-1 pt-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setQuery(chip);
                    setOpen(true);
                  }}
                  className="rounded-pill border border-line bg-sand/60 px-2.5 py-1 text-[11px] font-semibold text-inkSoft transition hover:border-emerald/40 hover:bg-emerald-soft/60 hover:text-emerald"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {showPresets.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">
                Punjab district centres
              </p>
              {showPresets.map((preset, index) => (
                <button
                  key={preset.id}
                  id={`${inputId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(preset)}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition",
                    activeIndex === index ? "bg-emerald-soft/70" : "hover:bg-sand/80",
                  )}
                >
                  <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-lg bg-emerald-soft text-emerald">
                    <Icon name="pin" className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{preset.label}</span>
                    <span className="block truncate text-xs text-inkMuted">{preset.detail}</span>
                  </span>
                  <span className={cn("rounded-pill px-1.5 py-0.5 text-[9px] font-bold", sourceClass(preset))}>
                    {sourceLabel(preset)}
                  </span>
                </button>
              ))}
            </>
          )}

          {loading && results.length === 0 && (
            <div className="flex items-center gap-2 px-2.5 py-3 text-xs text-inkSoft">
              <Spinner className="h-3.5 w-3.5" /> Searching local places and OpenStreetMap…
            </div>
          )}
          {error && <p className="px-2.5 py-2 text-xs font-medium text-rose">{error}</p>}

          {results.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">
                {hasLocalReference ? "Local reference & OpenStreetMap matches" : "OpenStreetMap & fallback matches"}
              </p>
              {results.map((place, index) => {
                const optionIndex = showPresets.length + index;
                return (
                  <button
                    key={place.id}
                    id={`${inputId}-option-${optionIndex}`}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === optionIndex}
                    onMouseEnter={() => setActiveIndex(optionIndex)}
                    onClick={() => choose(place)}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition",
                      activeIndex === optionIndex ? "bg-emerald-soft/70" : "hover:bg-sand/80",
                    )}
                  >
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-teal-soft text-[11px] font-bold text-teal">
                      {place.source === "public-reference" ? place.category === "university" ? "U" : "L" : place.kind === "facility" ? "F" : <Icon name="compass" className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{place.label}</span>
                      <span className="block truncate text-xs text-inkMuted">{place.detail}</span>
                    </span>
                    <span className={cn("shrink-0 rounded-pill px-1.5 py-0.5 text-[9px] font-bold", sourceClass(place))}>
                      {sourceLabel(place)}
                    </span>
                  </button>
                );
              })}
            </>
          )}

          {!loading && !error && results.length === 0 && showPresets.length === 0 && query.trim().length >= 2 && (
            <p className="px-2.5 py-3 text-xs leading-relaxed text-inkSoft">
              No matches yet. Try LUMS, FAST, a university, or a district such as Lahore, Multan, or Sialkot.
            </p>
          )}
          {!loading && query.trim().length < 2 && (
            <p className="px-2.5 pb-1.5 pt-2 text-[11px] leading-relaxed text-inkMuted">
              Type at least two characters, or pick a Punjab district centre. Public-reference place names carry no safety data; live search uses OpenStreetMap.
            </p>
          )}
          {remoteSource && results.some((place) => place.source === "nominatim" || place.source === "photon") && (
            <p className="border-t border-line/60 px-2.5 py-1.5 text-[10px] text-inkMuted">
              Live place results via OpenStreetMap. Reference badges identify bundled name/location records.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
