import { BACKEND_ORIGIN } from "./api";

const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function taka(value) {
  const n = Number(value || 0);
  return `৳${money.format(Math.round(n))}`;
}

export function compactTaka(value) {
  const n = Number(value || 0);
  if (n >= 10000000) return `৳${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `৳${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `৳${(n / 1000).toFixed(1)}k`;
  return `৳${Math.round(n)}`;
}

export function img(url) {
  if (!url) return "";
  if (/^(https?:|blob:|data:)/.test(url)) return url;
  return `${BACKEND_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function date(value, opts = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", opts);
}

export function dateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const ORDER_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export const STATUS_STYLE = {
  pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
  confirmed: "bg-sky-50 text-sky-800 ring-sky-600/20",
  processing: "bg-indigo-50 text-indigo-800 ring-indigo-600/20",
  shipped: "bg-violet-50 text-violet-800 ring-violet-600/20",
  delivered: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  cancelled: "bg-red-50 text-red-700 ring-red-600/20",
  unpaid: "bg-slate-100 text-slate-700 ring-slate-500/20",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  refunded: "bg-orange-50 text-orange-800 ring-orange-600/20",
};

export function cls(...parts) {
  return parts.filter(Boolean).join(" ");
}
