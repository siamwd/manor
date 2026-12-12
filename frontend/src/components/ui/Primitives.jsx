import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon";
import { cls, taka } from "../../lib/format";

export function Price({ price, finalPrice, className = "", size = "base" }) {
  const onSale = finalPrice != null && Number(finalPrice) < Number(price);
  const big = size === "lg";
  return (
    <div className={cls("flex items-baseline gap-2", className)}>
      <span className={cls(big ? "text-2xl" : "text-[15px]", "font-semibold", onSale ? "text-sale" : "text-ink")}>
        {taka(onSale ? finalPrice : price)}
      </span>
      {onSale && <span className={cls(big ? "text-base" : "text-[13px]", "text-muted line-through")}>{taka(price)}</span>}
    </div>
  );
}

export function Stars({ value = 0, size = 14, className = "" }) {
  return (
    <div className={cls("flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon
          key={i}
          name="star"
          size={size}
          filled={value >= i - 0.25}
          stroke={1.4}
          className={value >= i - 0.25 ? "text-bronze" : "text-line"}
        />
      ))}
    </div>
  );
}

export function Spinner({ className = "" }) {
  return (
    <span
      className={cls("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
      role="status"
      aria-label="Loading"
    />
  );
}

export function EmptyState({ icon = "bag", title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-cream text-ink">
        <Icon name={icon} size={30} stroke={1.3} />
      </div>
      <h3 className="font-display text-3xl font-semibold">{title}</h3>
      {text && <p className="mt-2 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
      {items.map((item, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1.5">
          {i > 0 && <Icon name="chevron-right" size={12} />}
          {item.to ? (
            <Link to={item.to} className="hover:text-ink">
              {item.label}
            </Link>
          ) : (
            <span className="max-w-[60vw] truncate text-ink sm:max-w-md">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function SectionHeader({ eyebrow, title, action, center = false }) {
  return (
    <div className={cls("mb-10 flex gap-6", center ? "flex-col items-center text-center" : "items-end justify-between")}>
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="heading">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function QuantityInput({ value, onChange, max = 99, small = false }) {
  const h = small ? "h-9" : "h-12";
  return (
    <div className={cls("inline-flex items-center border border-line", h)}>
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        className={cls("flex h-full items-center justify-center text-ink disabled:text-line", small ? "w-8" : "w-11")}
      >
        <Icon name="minus" size={14} />
      </button>
      <span className={cls("text-center text-sm font-medium tabular-nums", small ? "w-7" : "w-10")}>{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={cls("flex h-full items-center justify-center text-ink disabled:text-line", small ? "w-8" : "w-11")}
      >
        <Icon name="plus" size={14} />
      </button>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[3/4] w-full" />
      <div className="skeleton mt-4 h-3 w-1/3" />
      <div className="skeleton mt-2 h-4 w-3/4" />
      <div className="skeleton mt-2 h-4 w-1/4" />
    </div>
  );
}

const ALERT_TONES = {
  error: { box: "border-sale bg-red-50 text-sale shadow-[0_10px_28px_-14px_rgba(180,35,24,.55)]", dot: "bg-sale", icon: "alert" },
  info: { box: "border-ink bg-cream text-ink", dot: "bg-ink", icon: "user" },
  success: { box: "border-success bg-emerald-50 text-success", dot: "bg-success", icon: "check" },
};

/**
 * Highlighted message that is hard to miss: coloured left bar, icon, a shake on
 * appear (errors) and it scrolls itself into view if it is off-screen.
 * Remount it (change its `key`) to shake again for a repeated error.
 */
export function Alert({ children, title, tone = "error", className = "", compact = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 100 || r.bottom > window.innerHeight - 80) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);
  const t = ALERT_TONES[tone] || ALERT_TONES.error;
  return (
    <div
      ref={ref}
      role={tone === "error" ? "alert" : "status"}
      className={cls("flex items-start gap-3 border-l-4", compact ? "px-3 py-2.5 text-[13px]" : "px-4 py-3.5 text-sm", t.box, tone === "error" && "animate-shake", className)}
    >
      <span className={cls("flex shrink-0 items-center justify-center rounded-full text-white", compact ? "h-5 w-5" : "h-6 w-6", t.dot)}>
        <Icon name={t.icon} size={compact ? 12 : 14} stroke={2.4} />
      </span>
      <div className={cls("min-w-0 flex-1", compact ? "pt-px" : "pt-0.5")}>
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5 text-ink-soft" : "font-medium"}>{children}</div>
      </div>
    </div>
  );
}
