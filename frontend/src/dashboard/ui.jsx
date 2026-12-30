import { useEffect, useMemo, useState } from "react";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import { cls, img, STATUS_STYLE } from "../lib/format";
import { useLockBody } from "../lib/hooks";

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Pill({ status, children }) {
  return (
    <span className={cls("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset", STATUS_STYLE[status] || "bg-slate-100 text-slate-700 ring-slate-500/20")}>
      {children || status}
    </span>
  );
}

export function Modal({ open, onClose, title, children, footer, size = "max-w-2xl" }) {
  useLockBody(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cls("relative flex max-h-[92vh] w-full animate-fade-up flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl", size)}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="-mr-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function SidePanel({ open, onClose, title, children, footer }) {
  useLockBody(open);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40" onClick={onClose} />
      <div className="absolute top-0 right-0 bottom-0 flex w-full max-w-xl animate-slide-in-right flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="-mr-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && <div className="border-t border-slate-100 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, title = "Are you sure?", text, confirmLabel = "Delete", busy }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="max-w-md"
      footer={
        <>
          <button onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={busy} className="d-btn-danger">
            {busy ? <Spinner /> : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-600">{text || "This action cannot be undone."}</p>
    </Modal>
  );
}

export function Field({ label, hint, children, className = "", error }) {
  return (
    <div className={className}>
      {label && <label className="d-label">{label}</label>}
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-slate-200 px-3.5 py-3 hover:bg-slate-50">
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span className={cls("relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-slate-900" : "bg-slate-200")}>
        <span className={cls("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </span>
    </label>
  );
}

export function SwitchCell({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cls("relative h-5 w-9 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50", checked ? "bg-emerald-500" : "bg-slate-200")}
    >
      <span className={cls("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
    </button>
  );
}

export function ImageInput({ value, onChange, label = "Image", aspect = "aspect-square" }) {
  const preview = useMemo(() => (value instanceof File ? URL.createObjectURL(value) : value ? img(value) : null), [value]);
  useEffect(() => () => value instanceof File && URL.revokeObjectURL(preview), [value, preview]);
  return (
    <div>
      <span className="d-label">{label}</span>
      <label className={cls("group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 transition hover:border-slate-400", aspect)}>
        {preview ? (
          <>
            <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100">Change image</span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-2 p-4 text-center text-xs text-slate-500">
            <Icon name="upload" size={22} />
            Click to upload
            <span className="text-slate-400">JPG, PNG or WEBP</span>
          </span>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files[0] && onChange(e.target.files[0])} />
      </label>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…" }) {
  return (
    <div className="relative">
      <Icon name="search" size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="d-input w-64 pl-9" aria-label={placeholder} />
    </div>
  );
}

export function Table({ columns, rows, loading, empty = "Nothing here yet.", onRowClick, rowKey = (r) => r.id }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={cls("px-4 py-3 font-medium whitespace-nowrap", c.className)}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-4">
                      <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-16 text-center text-sm text-slate-500">
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cls("transition", onRowClick && "cursor-pointer hover:bg-slate-50")}>
                  {columns.map((c) => (
                    <td key={c.key} className={cls("px-4 py-3 align-middle", c.className)}>
                      {c.render ? c.render(r) : r[c.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function usePaged(rows, size = 10) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  useEffect(() => {
    if (page > pages) setPage(1);
  }, [page, pages]);
  return { page, pages, setPage, slice: rows.slice((page - 1) * size, page * size), total: rows.length, size };
}

export function Pager({ page, pages, setPage, total, size }) {
  if (total <= size) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
      <span>
        {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}
      </span>
      <div className="flex gap-2">
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="d-btn-ghost px-2.5" aria-label="Previous page">
          <Icon name="chevron-left" size={16} />
        </button>
        <span className="flex items-center px-2 tabular-nums">
          {page} / {pages}
        </span>
        <button disabled={page === pages} onClick={() => setPage(page + 1)} className="d-btn-ghost px-2.5" aria-label="Next page">
          <Icon name="chevron-right" size={16} />
        </button>
      </div>
    </div>
  );
}

export function Thumb({ src, className = "h-10 w-10" }) {
  return <div className={cls("shrink-0 overflow-hidden rounded-lg bg-slate-100", className)}>{src && <img src={img(src)} alt="" onError={(e) => (e.currentTarget.style.visibility = "hidden")} className="h-full w-full object-cover" />}</div>;
}
