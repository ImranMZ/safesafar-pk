"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { useDemo } from "@/lib/demo/workspace";
import { Icon, type IconName } from "./icons";

/* -------------------------------------------------------------------------- */
/* Motion helpers                                                             */
/* -------------------------------------------------------------------------- */

export function useSafarReducedMotion(): boolean {
  const os = useReducedMotion();
  const { state } = useDemo();
  return Boolean(os) || state.prefs.reduceMotion;
}

export function Reveal({
  children,
  delay = 0,
  y = 16,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useSafarReducedMotion();
  return (
    <m.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </m.div>
  );
}

export function CountUp({
  value,
  duration = 1100,
  format = (n: number) => Math.round(n).toLocaleString("en-PK"),
  className,
}: {
  value: number;
  duration?: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const reduce = useSafarReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      return;
    }
    startedRef.current = true;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduce]);

  return <span className={className}>{format(display)}</span>;
}

/* -------------------------------------------------------------------------- */
/* Button                                                                     */
/* -------------------------------------------------------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "marigold" | "danger" | "teal" | "soft";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-emerald text-paper shadow-[0_10px_24px_rgba(14,77,58,0.24)] hover:bg-emerald-deep active:translate-y-px",
  secondary:
    "border border-line bg-white/85 text-ink shadow-soft hover:border-emerald/40 hover:bg-white active:translate-y-px",
  ghost: "text-inkSoft hover:bg-sand/70 hover:text-ink",
  marigold: "bg-marigold text-ink shadow-[0_10px_24px_rgba(227,154,43,0.28)] hover:bg-[#d98d20] active:translate-y-px",
  danger: "bg-rose text-white shadow-[0_10px_24px_rgba(184,58,82,0.26)] hover:bg-rose-deep active:translate-y-px",
  teal: "bg-teal text-white shadow-[0_10px_24px_rgba(15,118,110,0.24)] hover:bg-[#0c655e] active:translate-y-px",
  soft: "bg-sand text-ink hover:bg-sandDeep/70",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-xl",
  md: "h-11 px-5 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2.5 rounded-2xl",
};

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  href?: string;
  external?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { children?: ReactNode };

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  href,
  external,
  loading,
  fullWidth,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const classes = cn(
    "inline-flex select-none items-center justify-center font-semibold tracking-[-0.005em] transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    fullWidth && "w-full",
    className,
  );
  const iconSize = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";
  const content = (
    <>
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : icon ? (
        <Icon name={icon} className={iconSize} />
      ) : null}
      {children}
      {iconRight && <Icon name={iconRight} className={iconSize} />}
    </>
  );
  if (href) {
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Cards, headings, badges                                                    */
/* -------------------------------------------------------------------------- */

export function Card({
  children,
  className,
  as: Tag = "div",
  interactive,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "li";
  interactive?: boolean;
}) {
  return (
    <Tag
      className={cn(
        "safar-card",
        interactive && "transition duration-300 hover:-translate-y-0.5 hover:shadow-lift",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function SectionHeading({
  kicker,
  title,
  description,
  action,
  align = "left",
  urdu,
}: {
  kicker?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  urdu?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-wrap items-end justify-between gap-4",
        align === "center" && "flex-col items-center text-center",
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {kicker && (
          <p className="safar-kicker mb-1.5 flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-marigold" />
            {kicker}
          </p>
        )}
        <h2 className="text-balance font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">
          {title}
        </h2>
        {urdu && (
          <p lang="ur" dir="rtl" className="mt-1 font-urdu text-sm text-emerald/80">
            {urdu}
          </p>
        )}
        {description && <p className="mt-2 text-sm leading-relaxed text-inkSoft">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export type BadgeTone = "emerald" | "teal" | "marigold" | "rose" | "leaf" | "sky" | "sand" | "ink";

const BADGE_TONES: Record<BadgeTone, string> = {
  emerald: "bg-emerald-soft text-emerald border-emerald/15",
  teal: "bg-teal-soft text-teal border-teal/15",
  marigold: "bg-marigold-soft text-marigold-deep border-marigold/25",
  rose: "bg-rose-soft text-rose-deep border-rose/15",
  leaf: "bg-leaf-soft text-leaf border-leaf/15",
  sky: "bg-sky-soft text-sky border-sky/15",
  sand: "bg-sand text-inkSoft border-line",
  ink: "bg-ink text-paper border-ink",
};

export function Badge({
  children,
  tone = "sand",
  dot,
  className,
  icon,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  icon?: IconName;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11px] font-semibold leading-none",
        BADGE_TONES[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

export function SyntheticBadge({ label = "Synthetic", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border border-marigold/40 bg-marigold-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-marigold-deep",
        className,
      )}
      title="This record is fictional demonstration content."
    >
      <span className="h-1.5 w-1.5 rounded-full bg-marigold-deep" aria-hidden="true" />
      {label}
    </span>
  );
}

export function SyntheticNotice({
  compact,
  className,
  text = "All records in SafeSafar are fictional demonstration data. Nothing here describes a real incident, facility, patrol, or person — and nothing is sent to emergency services.",
}: {
  compact?: boolean;
  className?: string;
  text?: string;
}) {
  if (compact) {
    return (
      <p className={cn("flex items-start gap-2 text-xs leading-relaxed text-inkSoft", className)}>
        <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-marigold-deep" />
        <span>{text}</span>
      </p>
    );
  }
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-tile border border-marigold/30 bg-marigold-soft/70 px-4 py-3 text-[13px] leading-relaxed text-ink",
        className,
      )}
      role="note"
    >
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-marigold/25 text-marigold-deep">
        <Icon name="sparkles" className="h-4 w-4" />
      </span>
      <p>
        <strong className="font-semibold">Synthetic demo.</strong> {text}
      </p>
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  urdu,
  description,
  actions,
  icon,
  children,
}: {
  kicker?: string;
  title: string;
  urdu?: string;
  description?: string;
  actions?: ReactNode;
  icon?: IconName;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          {kicker && (
            <p className="safar-kicker mb-2 flex items-center gap-2">
              {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
              {kicker}
            </p>
          )}
          <h1 className="text-balance font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[38px]">
            {title}
          </h1>
          {urdu && (
            <p lang="ur" dir="rtl" className="mt-1.5 text-right font-urdu text-base leading-8 text-emerald/80 sm:w-fit">
              {urdu}
            </p>
          )}
          {description && <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-inkSoft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Form controls                                                              */
/* -------------------------------------------------------------------------- */

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <label className={cn("block", className)} htmlFor={htmlFor}>
      <span className="safar-label">
        {label}
        {required && <span className="ml-1 text-rose">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-inkMuted">{hint}</span>}
      {error && (
        <span className="mt-1 flex items-center gap-1 text-xs font-medium text-rose" role="alert">
          <Icon name="alert" className="h-3.5 w-3.5" />
          {error}
        </span>
      )}
    </label>
  );
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("safar-field", className)} {...rest} />;
}

export function SelectInput({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("safar-field appearance-none bg-[length:16px] pr-9", className)} {...rest}>
      {children}
    </select>
  );
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("safar-field min-h-[110px] resize-y", className)} {...rest} />;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-4", disabled && "cursor-not-allowed opacity-60")}>
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-inkSoft">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-pill border transition-colors duration-200",
          checked ? "border-emerald bg-emerald" : "border-line bg-sand",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-all duration-200",
            checked ? "left-[22px]" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* Tabs, empty state, modal, misc                                             */
/* -------------------------------------------------------------------------- */

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
  size = "md",
}: {
  items: { key: T; label: string; count?: number; icon?: IconName }[];
  value: T;
  onChange: (key: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={cn("no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white/60 p-1", className)}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-1.5 rounded-xl font-semibold transition",
              size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-[13px]",
              active ? "bg-emerald text-paper shadow-[0_6px_16px_rgba(14,77,58,0.22)]" : "text-inkSoft hover:bg-sand/70 hover:text-ink",
            )}
          >
            {item.icon && <Icon name={item.icon} className="h-4 w-4" />}
            {item.label}
            {typeof item.count === "number" && (
              <span
                className={cn(
                  "ml-0.5 rounded-pill px-1.5 py-0.5 text-[10px] font-bold leading-none",
                  active ? "bg-white/15 text-paper" : "bg-sand text-inkSoft",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon = "inbox",
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-tile border border-dashed border-line bg-white/45 px-6 py-12 text-center">
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-sand text-emerald">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-inkSoft">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const titleId = useMemo(() => `modal-${Math.random().toString(36).slice(2, 8)}`, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <m.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={cn(
              "flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[26px] border border-line bg-paper shadow-lift sm:rounded-[26px]",
              widths[size],
            )}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line/80 bg-white/60 px-5 py-4 sm:px-6">
              <div>
                <h2 id={titleId} className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">
                  {title}
                </h2>
                {description && <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-inkSoft transition hover:bg-sand hover:text-ink"
                aria-label="Close dialog"
              >
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
            <div className="safe-scroll flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/80 bg-white/60 px-5 py-3.5 sm:px-6">
                {footer}
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export function SuccessCheck({ className = "h-14 w-14", label = "Done" }: { className?: string; label?: string }) {
  return (
    <span className={cn("relative inline-grid place-items-center", className)} role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <circle cx="32" cy="32" r="29" fill="#e3f1e7" stroke="#247348" strokeWidth="2" />
        <path
          d="M20 33.5 28.5 42 45 24"
          fill="none"
          stroke="#247348"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="42"
          strokeDashoffset="42"
          style={{ animation: "check-draw 520ms cubic-bezier(0.22, 1, 0.36, 1) 120ms forwards" }}
        />
      </svg>
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "emerald",
  className,
  label,
}: {
  value: number;
  tone?: "emerald" | "marigold" | "rose" | "teal";
  className?: string;
  label?: string;
}) {
  const tones = { emerald: "bg-emerald", marigold: "bg-marigold", rose: "bg-rose", teal: "bg-teal" };
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-pill bg-sand", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label ?? "Progress"}
    >
      <div
        className={cn("h-full rounded-pill transition-[width] duration-500 ease-out", tones[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function StatCard({
  label,
  value,
  suffix,
  hint,
  icon,
  tone = "emerald",
  delay = 0,
}: {
  label: string;
  value: number;
  suffix?: string;
  hint?: string;
  icon?: IconName;
  tone?: "emerald" | "teal" | "marigold" | "rose";
  delay?: number;
}) {
  const toneClasses = {
    emerald: "bg-emerald-soft text-emerald",
    teal: "bg-teal-soft text-teal",
    marigold: "bg-marigold-soft text-marigold-deep",
    rose: "bg-rose-soft text-rose-deep",
  };
  return (
    <Reveal delay={delay}>
      <Card className="group overflow-hidden p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-inkMuted">{label}</p>
          {icon && (
            <span className={cn("grid h-9 w-9 place-items-center rounded-xl transition-transform duration-300 group-hover:-rotate-6", toneClasses[tone])}>
              <Icon name={icon} className="h-[18px] w-[18px]" />
            </span>
          )}
        </div>
        <p className="mt-2 font-display text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
          <CountUp value={value} />
          {suffix && <span className="ml-1 text-lg font-medium text-inkSoft">{suffix}</span>}
        </p>
        {hint && <p className="mt-2 text-xs leading-relaxed text-inkSoft">{hint}</p>}
      </Card>
    </Reveal>
  );
}

export function InlineNote({
  tone = "teal",
  icon = "info",
  children,
  className,
}: {
  tone?: "teal" | "marigold" | "rose" | "emerald";
  icon?: IconName;
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    teal: "border-teal/20 bg-teal-soft/70 text-ink",
    marigold: "border-marigold/30 bg-marigold-soft/70 text-ink",
    rose: "border-rose/20 bg-rose-soft/70 text-ink",
    emerald: "border-emerald/20 bg-emerald-soft/70 text-ink",
  };
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] leading-relaxed", tones[tone], className)}>
      <Icon name={icon} className="mt-0.5 h-4 w-4 shrink-0 text-current opacity-70" />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-inkMuted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}
