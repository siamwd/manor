import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { API_URL, BACKEND_ORIGIN, errorMessage, toFormData } from "../lib/api";
import { useApi } from "../lib/hooks";
import { cls, date } from "../lib/format";
import ProviderBadge from "../components/ui/ProviderBadge";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { Confirm, Field, Modal, PageHeader, SwitchCell, Toggle } from "./ui";

export default function Settings() {
  const { config } = useStore();
  const { user } = useAuth();
  const homepage = useCan("homepage");
  return (
    <div>
      <PageHeader title="Settings" subtitle="Payment options, subscribers and store information." />
      <div className="grid gap-6 xl:grid-cols-2">
        <PaymentMethods />
        <div className="space-y-6">
          <section className="card p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Delivery</h2>
                <p className="text-xs text-slate-500">Charges and the free-delivery amount.</p>
              </div>
              <Link hidden={!homepage.view} to="/dashboard/home-page" className="d-btn-ghost">
                <Icon name="edit" size={15} /> Edit
              </Link>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              {[
                ["Inside Dhaka", `৳${config.delivery_inside}`],
                ["Outside Dhaka", `৳${config.delivery_outside}`],
                ["Free over", Number(config.free_shipping_threshold) ? `৳${config.free_shipping_threshold}` : "Off"],
              ].map(([l, v]) => (
                <div key={l} className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{l}</dt>
                  <dd className="mt-1 font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <Subscribers />
          <section hidden={!user.is_superuser} className="card p-5">
            <h2 className="text-sm font-semibold">Developer</h2>
            <p className="mb-4 text-xs text-slate-500">Useful links for managing the backend.</p>
            <div className="flex flex-wrap gap-2">
              <a href={`${BACKEND_ORIGIN}/admin/`} target="_blank" rel="noreferrer" className="d-btn-ghost">
                <Icon name="external" size={15} /> Django admin
              </a>
              <a href={`${API_URL}/docs/`} target="_blank" rel="noreferrer" className="d-btn-ghost">
                <Icon name="external" size={15} /> API docs
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

const KINDS = [
  ["cod", "Cash on delivery"],
  ["mobile", "Mobile banking (bKash, Nagad, Rocket…)"],
  ["card", "Card"],
  ["other", "Other"],
];
const EMPTY_METHOD = { name: "", code: "", kind: "mobile", description: "", account_number: "", account_type: "personal", gateway_enabled: false, sort_order: 50, is_active: true };

function methodNote(m) {
  if (m.kind === "mobile" && !m.gateway_enabled && !m.account_number) return { warn: true, text: "Add your account number — shows as “Coming soon” until then." };
  if (m.kind === "card" && !m.gateway_enabled) return { warn: true, text: "Shows as “Coming soon” until a gateway is connected." };
  if (m.gateway_enabled) return { warn: false, text: "Paid through the connected gateway." };
  if (m.kind === "mobile") return { warn: false, text: `Customers send to ${m.account_number} and enter their TrxID.` };
  return null;
}

function PaymentMethods() {
  const can = useCan("settings");
  const { data: methods, setData, reload } = useApi("/payment-methods/", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function toggle(m, v) {
    setData((list) => list.map((x) => (x.id === m.id ? { ...x, is_active: v } : x)));
    try {
      await api.patch(`/payment-methods/${m.id}/`, { is_active: v });
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { is_online: _ignored, ...rest } = editing;
      let payload = { ...rest, code: (editing.code || editing.name).toLowerCase().replace(/[^a-z0-9]+/g, "-") };
      if (typeof payload.logo === "string") delete payload.logo; // unchanged
      if (payload.logo instanceof File) payload = toFormData(payload);
      if (editing.id) await api.patch(`/payment-methods/${editing.id}/`, payload);
      else await api.post("/payment-methods/", payload);
      toast("Payment method saved");
      setEditing(null);
      reload();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    try {
      await api.delete(`/payment-methods/${deleting.id}/`);
      setDeleting(null);
      reload();
      toast("Payment method deleted");
    } catch (err) {
      setDeleting(null);
      toast(errorMessage(err), "error");
    }
  }

  const groups = [
    ["Pay on delivery", methods.filter((m) => !m.is_online)],
    ["Online payment", methods.filter((m) => m.is_online)],
  ];

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Payment methods</h2>
          <p className="text-xs text-slate-500">Shown to customers at checkout.</p>
        </div>
        <button hidden={!can.add} onClick={() => setEditing({ ...EMPTY_METHOD })} className="d-btn-ghost">
          <Icon name="plus" size={15} /> Add
        </button>
      </div>
      <div className="space-y-5">
        {groups.map(([label, list]) => (
          <div key={label}>
            <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {list.map((m) => {
                const note = methodNote(m);
                return (
                  <li key={m.id} className={cls("flex items-center gap-3 px-4 py-3", !m.is_active && "bg-slate-50")}>
                    <ProviderBadge method={m} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className={cls("text-sm font-medium", !m.is_active && "text-slate-400")}>
                        {m.name}
                        {m.gateway_enabled && <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">Gateway</span>}
                      </p>
                      {note && (
                        <p className={cls("flex items-start gap-1 text-xs leading-snug", note.warn ? "text-amber-700" : "text-slate-500")}>
                          {note.warn && <Icon name="alert" size={12} />} {note.text}
                        </p>
                      )}
                    </div>
                    <SwitchCell disabled={!can.change} checked={m.is_active} onChange={(v) => toggle(m, v)} label={`Enable ${m.name}`} />
                    <button hidden={!can.change} onClick={() => setEditing({ ...EMPTY_METHOD, ...m, description: m.description || "" })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Edit ${m.name}`}>
                      <Icon name="edit" size={15} />
                    </button>
                    <button hidden={!can.delete} onClick={() => setDeleting(m)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${m.name}`}>
                      <Icon name="trash" size={15} />
                    </button>
                  </li>
                );
              })}
              {!list.length && <li className="px-4 py-5 text-center text-sm text-slate-500">None yet.</li>}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-400">
        Payment gateways (bKash PGW, Nagad, SSLCommerz…) plug in through <code className="rounded bg-slate-100 px-1">backend/ecomapp/payments.py</code>; then turn on “Gateway connected” for that method.
      </p>
      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          size="max-w-lg"
          title={editing.id ? `Edit ${editing.name}` : "Add payment method"}
          footer={
            <>
              <button onClick={() => setEditing(null)} className="d-btn-ghost">
                Cancel
              </button>
              <button form="pm-form" disabled={busy} className="d-btn-primary">
                {busy ? <Spinner /> : "Save"}
              </button>
            </>
          }
        >
          <form id="pm-form" onSubmit={save} className="grid grid-cols-2 gap-4">
            <Field label="Name">
              <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="bKash" className="d-input" />
            </Field>
            <Field label="Type">
              <select value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value })} className="d-input">
                {KINDS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <div className="col-span-2 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-white">
                {editing.logo instanceof File ? (
                  <img src={URL.createObjectURL(editing.logo)} alt="" className="max-h-12 max-w-12 object-contain" />
                ) : (
                  <ProviderBadge method={editing} size={44} />
                )}
              </span>
              <div className="flex-1 text-xs text-slate-500">
                <p className="text-sm font-medium text-slate-800">Logo</p>
                Upload the official logo (PNG/SVG, transparent background). Without one, a built-in mark is shown.
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="d-btn-ghost cursor-pointer text-xs">
                  <Icon name="upload" size={14} /> Upload
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files[0] && setEditing({ ...editing, logo: e.target.files[0] })} />
                </label>
                {editing.logo && (
                  <button type="button" onClick={() => setEditing({ ...editing, logo: null })} className="text-xs text-slate-500 hover:text-red-600">
                    Remove
                  </button>
                )}
              </div>
            </div>
            {editing.kind === "mobile" && (
              <>
                <Field label="Account number" hint="Customers send money here">
                  <input value={editing.account_number} onChange={(e) => setEditing({ ...editing, account_number: e.target.value })} placeholder="01XXXXXXXXX" className="d-input" />
                </Field>
                <Field label="Account type">
                  <select value={editing.account_type} onChange={(e) => setEditing({ ...editing, account_type: e.target.value })} className="d-input">
                    <option value="personal">Personal (Send Money)</option>
                    <option value="agent">Agent (Cash Out)</option>
                    <option value="merchant">Merchant (Payment)</option>
                  </select>
                </Field>
              </>
            )}
            <Field label="Instructions for customer" className="col-span-2">
              <textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="e.g. Use your order phone number as reference." className="d-input" />
            </Field>
            <Field label="Code" hint="Used by the gateway, e.g. bkash">
              <input value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value })} placeholder={editing.name.toLowerCase()} className="d-input font-mono" />
            </Field>
            <Field label="Display order">
              <input type="number" min="0" value={editing.sort_order} onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })} className="d-input" />
            </Field>
            {(editing.kind === "mobile" || editing.kind === "card") && (
              <div className="col-span-2">
                <Toggle
                  checked={editing.gateway_enabled}
                  onChange={(v) => setEditing({ ...editing, gateway_enabled: v })}
                  label="Gateway connected"
                  description="Turn on only after the gateway is set up in payments.py — customers are then redirected to pay online."
                />
              </div>
            )}
          </form>
        </Modal>
      )}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} title={`Delete ${deleting?.name}?`} text="If past orders used this method, disable it instead." />
    </section>
  );
}

function Subscribers() {
  const can = useCan("settings");
  const { data: subs, setData } = useApi("/subscribers/", { initial: [] });
  const toast = useToast();

  function exportCsv() {
    const csv = ["email,subscribed_at", ...subs.map((s) => `${s.email},${s.created_at}`)].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "subscribers.csv";
    a.click();
  }

  async function remove(s) {
    try {
      await api.delete(`/subscribers/${s.id}/`);
      setData((list) => list.filter((x) => x.id !== s.id));
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Newsletter subscribers</h2>
          <p className="text-xs text-slate-500">{subs.length} people signed up</p>
        </div>
        <button onClick={exportCsv} disabled={!subs.length} className="d-btn-ghost">
          Export CSV
        </button>
      </div>
      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
        {subs.map((s) => (
          <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
            <span className="flex-1 truncate">{s.email}</span>
            <span className="text-xs text-slate-400">{date(s.created_at)}</span>
            <button hidden={!can.delete} onClick={() => remove(s)} className="rounded p-1 text-slate-400 hover:text-red-600" aria-label={`Remove ${s.email}`}>
              <Icon name="x" size={14} />
            </button>
          </li>
        ))}
        {!subs.length && <li className="px-4 py-6 text-center text-sm text-slate-500">No subscribers yet.</li>}
      </ul>
    </section>
  );
}
