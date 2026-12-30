import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage } from "../lib/api";
import { useApi, useDebounced } from "../lib/hooks";
import { cls, dateTime, img, ORDER_STATUSES, taka } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { PageHeader, Pager, Pill, SearchInput, SidePanel, Table, usePaged } from "./ui";

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState(params.get("status") || "");
  const [search, setSearch] = useState("");
  const term = useDebounced(search);
  const { data: orders, setData, loading, reload } = useApi("/orders/", { params: { search: term || undefined }, initial: [] });
  const [openId, setOpenId] = useState(params.get("open") ? Number(params.get("open")) : null);

  useEffect(() => {
    const next = new URLSearchParams();
    if (status) next.set("status", status);
    if (openId) next.set("open", openId);
    setParams(next, { replace: true });
  }, [status, openId, setParams]);

  const counts = useMemo(() => {
    const c = { "": orders.length };
    orders.forEach((o) => (c[o.status] = (c[o.status] || 0) + 1));
    return c;
  }, [orders]);

  const filtered = status ? orders.filter((o) => o.status === status) : orders;
  const paged = usePaged(filtered, 15);
  const open = orders.find((o) => o.id === openId);

  function exportCsv() {
    const rows = [["Order", "Date", "Customer", "Phone", "City", "Items", "Total", "Status", "Method", "Payment", "Paid from", "TrxID"]];
    filtered.forEach((o) => rows.push([o.order_number, o.created_at, o.name, o.phone, o.city, o.item_count, o.total, o.status, o.payment_method_name, o.payment_status, o.payment_phone, o.transaction_id]));
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  const columns = [
    {
      key: "order",
      label: "Order",
      render: (o) => (
        <div>
          <p className="font-medium text-slate-900">{o.order_number}</p>
          <p className="text-xs text-slate-500">{dateTime(o.created_at)}</p>
        </div>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (o) => (
        <div>
          <p>{o.name}</p>
          <p className="text-xs text-slate-500">
            {o.phone} · {o.city}
          </p>
        </div>
      ),
    },
    { key: "items", label: "Items", render: (o) => <span className="tabular-nums">{o.item_count}</span> },
    { key: "payment", label: "Payment", render: (o) => <div className="space-y-1"><p className="text-xs text-slate-600">{o.payment_method_name}{o.transaction_id && <span className="ml-1 font-mono text-slate-400">· {o.transaction_id}</span>}</p><Pill status={o.payment_status} /></div> },
    { key: "status", label: "Status", render: (o) => <Pill status={o.status} /> },
    { key: "total", label: "Total", className: "text-right", render: (o) => <span className="font-medium tabular-nums">{taka(o.total)}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle="Process, update and track every order."
        actions={
          <>
            <button onClick={reload} className="d-btn-ghost">
              <Icon name="refresh" size={16} /> Refresh
            </button>
            <button onClick={exportCsv} className="d-btn-ghost">
              <Icon name="upload" size={16} className="rotate-180" /> Export CSV
            </button>
          </>
        }
      />
      <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {[{ value: "", label: "All" }, ...ORDER_STATUSES].map((s) => (
          <button
            key={s.value}
            onClick={() => setStatus(s.value)}
            className={cls("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm transition", status === s.value ? "border-slate-900 font-medium text-slate-900" : "border-transparent text-slate-500 hover:text-slate-900")}
          >
            {s.label}
            <span className="rounded-full bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{counts[s.value] || 0}</span>
          </button>
        ))}
      </div>
      <div className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search order #, name, phone or TrxID…" />
      </div>
      <Table columns={columns} rows={paged.slice} loading={loading} onRowClick={(o) => setOpenId(o.id)} empty="No orders found." />
      <Pager {...paged} />
      {open && <OrderPanel order={open} onClose={() => setOpenId(null)} onChange={(o) => setData((list) => list.map((x) => (x.id === o.id ? o : x)))} />}
    </div>
  );
}

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function OrderPanel({ order, onClose, onChange }) {
  const can = useCan("orders");
  const toast = useToast();
  const [busy, setBusy] = useState(null);

  async function update(values, label) {
    setBusy(label);
    try {
      const { data } = await api.patch(`/orders/${order.id}/`, values);
      onChange(data);
      toast("Order updated");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  }

  function printInvoice() {
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) return;
    const rows = order.items
      .map((i) => `<tr><td>${esc(i.product_name)}${i.size ? ` (${esc(i.size)})` : ""}${i.color ? ` · ${esc(i.color)}` : ""}</td><td>${i.quantity}</td><td>৳${Number(i.price).toFixed(0)}</td><td>৳${(i.price * i.quantity).toFixed(0)}</td></tr>`)
      .join("");
    w.document.write(`<!doctype html><html><head><title>Invoice ${esc(order.order_number)}</title><style>
      body{font-family:Inter,system-ui,sans-serif;color:#111;padding:40px}h1{font-family:Georgia,serif;letter-spacing:.2em;margin:0}
      table{width:100%;border-collapse:collapse;margin-top:24px}th,td{padding:10px;border-bottom:1px solid #eee;text-align:left;font-size:13px}
      th{background:#f7f5f1;font-weight:600}.r{text-align:right}.muted{color:#666;font-size:13px}.tot td{font-weight:700;border:none}
      .grid{display:flex;justify-content:space-between;margin-top:32px}</style></head><body>
      <div class="grid" style="margin-top:0"><div><h1>MANOR</h1><p class="muted">hello@manor.com.bd · +880 1700-000000</p></div>
      <div style="text-align:right"><h2 style="margin:0">INVOICE</h2><p class="muted">${esc(order.order_number)}<br>${new Date(order.created_at).toLocaleString("en-GB")}</p></div></div>
      <div class="grid"><div><b>Bill to</b><p class="muted">${esc(order.name)}<br>${esc(order.phone)}<br>${esc(order.address)}, ${esc(order.city)}</p></div>
      <div style="text-align:right"><b>Payment</b><p class="muted">${esc(order.payment_method_name)}<br>${esc(order.payment_status)}${order.transaction_id ? `<br>TrxID ${esc(order.transaction_id)}` : ""}</p></div></div>
      <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${rows}
      <tr class="tot"><td colspan="3" class="r">Subtotal</td><td>৳${Number(order.subtotal).toFixed(0)}</td></tr>
      ${Number(order.discount) > 0 ? `<tr class="tot"><td colspan="3" class="r">Discount</td><td>−৳${Number(order.discount).toFixed(0)}</td></tr>` : ""}
      <tr class="tot"><td colspan="3" class="r">Delivery</td><td>৳${Number(order.delivery_charge).toFixed(0)}</td></tr>
      <tr class="tot"><td colspan="3" class="r">Total</td><td>৳${Number(order.total).toFixed(0)}</td></tr></tbody></table>
      <p class="muted" style="margin-top:40px">Thank you for shopping with MANOR.</p>
      <script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  }

  return (
    <SidePanel
      open
      onClose={onClose}
      title={order.order_number}
      footer={
        <div className="flex flex-wrap justify-between gap-2">
          <button onClick={printInvoice} className="d-btn-ghost">
            <Icon name="receipt" size={16} /> Print invoice
          </button>
          <a href={`tel:${order.phone}`} className="d-btn-primary">
            <Icon name="phone" size={16} /> Call customer
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="d-label">Order status {busy === "status" && <Spinner className="ml-1 h-3 w-3" />}</span>
            <select disabled={!can.change} value={order.status} onChange={(e) => update({ status: e.target.value }, "status")} className="d-input">
              {ORDER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="d-label">Payment status {busy === "payment" && <Spinner className="ml-1 h-3 w-3" />}</span>
            <select disabled={!can.change} value={order.payment_status} onChange={(e) => update({ payment_status: e.target.value }, "payment")} className="d-input">
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>
        </div>
        <p className="-mt-3 text-xs text-slate-500">Cancelling an order puts its items back into stock automatically.</p>

        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Payment</p>
              <p className="mt-1 font-medium">{order.payment_method_name}</p>
            </div>
            <Pill status={order.payment_status} />
          </div>
          {order.transaction_id ? (
            <dl className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
              <div>
                <dt className="text-xs text-slate-500">Sent from</dt>
                <dd className="font-medium tabular-nums">{order.payment_phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Transaction ID</dt>
                <dd className="font-mono font-medium">{order.transaction_id}</dd>
              </div>
            </dl>
          ) : (
            order.payment_method_kind === "cod" && <p className="mt-2 text-xs text-slate-500">Collect {taka(order.total)} on delivery. Marked paid automatically when delivered.</p>
          )}
          {can.change && order.payment_status === "unpaid" && order.transaction_id && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">Check the TrxID in your {order.payment_method_name} account, then confirm.</p>
              <button onClick={() => update({ payment_status: "paid", status: order.status === "pending" ? "confirmed" : order.status }, "payment")} disabled={!!busy} className="d-btn-primary shrink-0 bg-emerald-600 hover:bg-emerald-700">
                {busy === "payment" ? <Spinner /> : <><Icon name="check" size={15} /> Mark as paid</>}
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 p-4 text-sm">
          <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Customer</p>
          <p className="font-medium">{order.name}</p>
          <p className="text-slate-600">{order.phone}</p>
          {order.email && <p className="text-slate-600">{order.email}</p>}
          <p className="mt-2 text-slate-600">
            {order.address}, {order.city}
          </p>
          {order.customer && <p className="mt-2 text-xs text-slate-500">Registered account: {order.customer}</p>}
          {order.note && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
              <b>Note:</b> {order.note}
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Items</p>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 p-3">
                <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md bg-slate-100">{i.product_image && <img src={img(i.product_image)} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{i.product_name}</p>
                  <p className="text-xs text-slate-500">{[i.size && `Size ${i.size}`, i.color].filter(Boolean).join(" · ") || "—"}</p>
                </div>
                <p className="text-sm text-slate-500 tabular-nums">
                  {i.quantity} × {taka(i.price)}
                </p>
                <p className="w-20 text-right text-sm font-medium tabular-nums">{taka(i.quantity * i.price)}</p>
              </li>
            ))}
          </ul>
        </div>

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Subtotal</dt>
            <dd className="tabular-nums">{taka(order.subtotal)}</dd>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex justify-between">
              <dt className="text-slate-500">Discount ({order.coupon_code})</dt>
              <dd className="tabular-nums">−{taka(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-slate-500">Delivery</dt>
            <dd className="tabular-nums">{taka(order.delivery_charge)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{taka(order.total)}</dd>
          </div>
        </dl>
        <p className="text-xs text-slate-400">
          Placed {dateTime(order.created_at)} · Last updated {dateTime(order.updated_at)}
        </p>
      </div>
    </SidePanel>
  );
}
