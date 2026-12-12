import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { useApi } from "../lib/hooks";
import { useAuth } from "../context/AuthContext";
import { cls, compactTaka, dateTime, taka } from "../lib/format";
import { PageHeader, Pill, Thumb } from "./ui";
import { BarList, TimeSeriesChart } from "./Charts";

const RANGES = [
  [7, "7 days"],
  [30, "30 days"],
  [90, "90 days"],
];

export default function Overview() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState("revenue");
  const [view, setView] = useState("chart");
  const { data, loading, error, reload } = useApi("/dashboard/stats/", { params: { days } });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const k = data?.kpis;
  const series = (data?.series || []).map((d) => ({
    date: d.date,
    value: metric === "revenue" ? d.revenue : d.orders,
    extra: metric === "revenue" ? `${d.orders} orders` : taka(d.revenue),
  }));

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${user.first_name || user.username}`}
        subtitle="Here's what's happening with your store."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Date range">
              {RANGES.map(([v, l]) => (
                <button key={v} onClick={() => setDays(v)} aria-pressed={days === v} className={cls("rounded-md px-3 py-1.5 text-sm transition", days === v ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900")}>
                  {l}
                </button>
              ))}
            </div>
            <button onClick={reload} className="d-btn-ghost px-2.5" aria-label="Refresh">
              <Icon name="refresh" size={16} />
            </button>
          </div>
        }
      />

      {error && <div className="card mb-6 border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load statistics. Check that the backend is running.</div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue" value={k && taka(k.revenue)} change={k?.revenue_change} icon="tag" loading={loading} />
        <Kpi label="Orders" value={k?.orders} change={k?.orders_change} icon="receipt" loading={loading} />
        <Kpi label="Avg. order value" value={k && taka(k.avg_order_value)} change={k?.avg_order_value_change} icon="chart" loading={loading} />
        <Kpi label="New customers" value={k?.new_customers} change={k?.customers_change} icon="users" loading={loading} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{metric === "revenue" ? "Revenue" : "Orders"} over time</h2>
              <p className="text-xs text-slate-500">Last {days} days · excludes cancelled orders</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={metric} onChange={(e) => setMetric(e.target.value)} className="d-input w-auto py-1.5" aria-label="Metric">
                <option value="revenue">Revenue</option>
                <option value="orders">Orders</option>
              </select>
              <div className="flex rounded-lg border border-slate-200 p-0.5" role="group" aria-label="View">
                {[
                  ["chart", "chart"],
                  ["table", "table"],
                ].map(([v, icon]) => (
                  <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={`${v} view`} className={cls("rounded-md p-1.5", view === v ? "bg-slate-100 text-slate-900" : "text-slate-400")}>
                    <Icon name={icon} size={16} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          {loading ? (
            <div className="h-[260px] animate-pulse rounded-xl bg-slate-50" />
          ) : view === "chart" ? (
            <TimeSeriesChart data={series} label={metric} minMax={metric === "revenue" ? 1000 : 4} format={(v, axis) => (metric === "revenue" ? (axis ? compactTaka(v) : taka(v)) : Math.round(v))} />
          ) : (
            <div className="max-h-[260px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white text-xs text-slate-500">
                  <tr>
                    <th className="py-2 text-left font-medium">Date</th>
                    <th className="py-2 text-right font-medium">Orders</th>
                    <th className="py-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...data.series].reverse().map((d) => (
                    <tr key={d.date}>
                      <td className="py-2">{new Date(d.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                      <td className="py-2 text-right tabular-nums">{d.orders}</td>
                      <td className="py-2 text-right tabular-nums">{taka(d.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">Orders by status</h2>
          <p className="mb-5 text-xs text-slate-500">Last {days} days</p>
          {loading ? <div className="h-48 animate-pulse rounded-xl bg-slate-50" /> : <BarList rows={data.by_status.map((s) => ({ label: s.label, value: s.count }))} />}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <MiniStat label="Pending now" value={k?.pending_orders} to="/dashboard/orders?status=pending" />
            <MiniStat label="Total customers" value={k?.total_customers} to="/dashboard/customers" />
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent orders</h2>
            <Link to="/dashboard/orders" className="text-xs font-medium text-slate-500 hover:text-slate-900">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 text-left font-medium">Order</th>
                  <th className="px-5 py-2.5 text-left font-medium">Customer</th>
                  <th className="px-5 py-2.5 text-left font-medium">Status</th>
                  <th className="px-5 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recent_orders || []).map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link to={`/dashboard/orders?open=${o.id}`} className="font-medium hover:underline">
                        {o.order_number}
                      </Link>
                      <p className="text-xs text-slate-500">{dateTime(o.created_at)}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p>{o.name}</p>
                      <p className="text-xs text-slate-500">{o.phone}</p>
                    </td>
                    <td className="px-5 py-3">
                      <Pill status={o.status} />
                    </td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums">{taka(o.total)}</td>
                  </tr>
                ))}
                {!loading && !data?.recent_orders?.length && (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                      No orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Top products</h2>
            <ul className="space-y-3">
              {(data?.top_products || []).map((p, i) => (
                <li key={p.id ?? i} className="flex items-center gap-3">
                  <span className="w-4 text-xs text-slate-400 tabular-nums">{i + 1}</span>
                  <Thumb src={p.image} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.quantity} sold</p>
                  </div>
                  <span className="text-sm font-medium tabular-nums">{compactTaka(p.revenue)}</span>
                </li>
              ))}
              {!loading && !data?.top_products?.length && <p className="text-sm text-slate-500">No sales in this period.</p>}
            </ul>
          </section>
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Icon name="alert" size={16} className="text-amber-600" /> Low stock
              </h2>
              <Link to="/dashboard/products?stock=low" className="text-xs font-medium text-slate-500 hover:text-slate-900">
                Manage →
              </Link>
            </div>
            <ul className="space-y-3">
              {(data?.low_stock || []).map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Thumb src={p.image} className="h-9 w-9" />
                  <p className="min-w-0 flex-1 truncate text-sm">{p.name}</p>
                  <span className={cls("rounded-md px-2 py-0.5 text-xs font-medium", p.stock === 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800")}>
                    {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                </li>
              ))}
              {!loading && !data?.low_stock?.length && <p className="text-sm text-slate-500">All products are well stocked.</p>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, change, icon, loading }) {
  const up = change > 0;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon name={icon} size={16} />
        </span>
      </div>
      {loading ? <div className="mt-3 h-8 w-28 animate-pulse rounded bg-slate-100" /> : <p className="mt-2 text-[28px] font-semibold tracking-tight tabular-nums">{value ?? "—"}</p>}
      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
        {change == null ? (
          "No data for previous period"
        ) : (
          <>
            <span className={cls("inline-flex items-center gap-0.5 font-medium", up ? "text-emerald-700" : change < 0 ? "text-red-700" : "text-slate-600")}>
              <Icon name={up ? "trend-up" : "trend-down"} size={14} />
              {up ? "+" : ""}
              {change}%
            </span>
            vs previous period
          </>
        )}
      </p>
    </div>
  );
}

function MiniStat({ label, value, to }) {
  return (
    <Link to={to} className="rounded-lg bg-slate-50 p-3 transition hover:bg-slate-100">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value ?? "—"}</p>
    </Link>
  );
}
