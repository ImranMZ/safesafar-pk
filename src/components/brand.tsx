import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="SafeSafar logo: a map pin whose inner line forms an S">
      <defs>
        <linearGradient id="ss-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0e4d3a" />
          <stop offset="1" stopColor="#0a3a2c" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="45" height="45" rx="14" fill="url(#ss-logo-bg)" />
      <path
        d="M24 8c-7.2 0-12.6 5.2-12.6 12.1C11.4 28.3 24 39.5 24 39.5s12.6-11.2 12.6-19.4C36.6 13.2 31.2 8 24 8Z"
        fill="#fbf6ea"
        fillOpacity="0.1"
        stroke="#fbf6ea"
        strokeWidth="1.6"
      />
      <path
        d="M28.2 15.2c-1.1-1-2.6-1.5-4.2-1.5-3.3 0-5.9 2-5.9 4.7 0 2.5 2.1 3.8 5.6 4.5 2.9.6 4.1 1.3 4.1 2.7 0 1.6-1.6 2.7-3.9 2.7-1.9 0-3.6-.7-4.8-1.9"
        fill="none"
        stroke="#e39a2b"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="31.8" cy="14" r="1.7" fill="#e39a2b" />
    </svg>
  );
}

export function BrandWordmark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href="/" className={cn("group flex items-center gap-3", className)} aria-label="SafeSafar home">
      <span className="relative block">
        <LogoMark className="h-10 w-10 transition-transform duration-500 group-hover:-rotate-6" />
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-marigold shadow-[0_0_0_3px_rgba(251,246,234,0.9)]" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">
            Safe<span className="text-emerald">Safar</span>
          </span>
          <span lang="ur" dir="rtl" className="block font-urdu text-[11px] leading-5 text-inkSoft">
            سفر، حفاظت کے ساتھ
          </span>
        </span>
      )}
    </Link>
  );
}

/** Restrained truck-art style floral flourish used as a section divider. */
export function Flourish({ className = "h-5 w-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 20" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <path d="M4 10h96" stroke="#e39a2b" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M220 10h96" stroke="#e39a2b" strokeWidth="1.2" strokeLinecap="round" />
      <g fill="none" stroke="#0e4d3a" strokeWidth="1.3" strokeLinecap="round">
        <path d="M130 10c8-9 18-9 24 0-8 9-18 9-24 0Z" />
        <path d="M190 10c-8-9-18-9-24 0 8 9 18 9 24 0Z" />
        <path d="M112 10c7-6 14-6 18 0-7 6-14 6-18 0Z" opacity=".65" />
        <path d="M208 10c-7-6-14-6-18 0 7 6 14 6 18 0Z" opacity=".65" />
      </g>
      <circle cx="160" cy="10" r="3.4" fill="#b83a52" />
      <circle cx="160" cy="10" r="6" fill="none" stroke="#e39a2b" strokeWidth="1.2" />
      <circle cx="122" cy="10" r="1.6" fill="#0f766e" />
      <circle cx="198" cy="10" r="1.6" fill="#0f766e" />
    </svg>
  );
}

/** Eight-point girih star rosette. */
export function GirihStar({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M50 6 61 24 81 17 74 37 94 50 74 63 81 83 61 76 50 94 39 76 19 83 26 63 6 50 26 37 19 17 39 24Z" />
        <path d="M50 22 61 41 82 50 61 59 50 78 39 59 18 50 39 41Z" opacity=".7" />
        <circle cx="50" cy="50" r="11" />
        <path d="M50 6v16M50 78v16M6 50h16M78 50h16" opacity=".55" />
      </g>
    </svg>
  );
}

/** Arch-topped frame used on hero artwork and card corners. */
export function ArchFrame({ className = "h-24 w-20" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 96" className={className} aria-hidden="true">
      <path
        d="M8 92V42C8 22 22 6 40 6s32 16 32 36v50"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M16 92V44c0-15 11-28 24-28s24 13 24 28v48" fill="none" stroke="currentColor" strokeWidth="1" opacity=".55" />
      <path d="M40 30 50 44 40 58 30 44Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
