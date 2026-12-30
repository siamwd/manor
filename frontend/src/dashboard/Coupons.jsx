import { useState } from "react";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage } from "../lib/api";
import { useApi } from "../lib/hooks";
import { date, taka } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { Confirm, Field, Modal, PageHeader, Pill, SwitchCell, Table } from "./ui";

export default function Coupons() {
  const can = useCan("coupons");
  const { data: coupons, setData, loading, reload } = useApi("/coupons/", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function toggle(c, v) {
    setData((list) => list.map((x) => (x.id === c.id ? { ...x, is_active: v } : x)));
    try {
      await api.patch(`/coupons/${c.id}/`, { is_active: v });
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/coupons/${deleting.id}/`);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      setDeleting(null);
      toast("Coupon deleted");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const state = (c) => {
    if (!c.is_active) return ["cancelled", "Inactive"];
    if (c.expires_at && new Date(c.expires_at) < new Date()) return ["cancelled", "Expired"];
    if (c.usage_limit != null && c.used_count >= c.usage_limit) return ["pending", "Used up"];
    return ["delivered", "Active"];
  };

  const columns = [
    {
      key: "code",
      label: "Code",
      render: (c) => (
        <button
          onClick={() => {
            navigator.clipboard?.writeText(c.code);
            toast(`Copied ${c.code}`);
          }}
          className="inline-flex items-center gap-2 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-sm font-semibold"
          title="Copy code"
        >
          {c.code} <Icon name="copy" size={13} className="text-slate-400" />
        </button>
      ),
    },
    { key: "value", label: "Discount", render: (c) => (c.discount_type === "percent" ? `${Number(c.value)}% off${c.max_discount ? ` (max ${taka(c.max_discount)})` : ""}` : `${taka(c.value)} off`) },
    { key: "min", label: "Min. order", render: (c) => (Number(c.min_order) ? taka(c.min_order) : "—") },
    { key: "usage", label: "Used", render: (c) => <span className="tabular-nums">{c.used_count}{c.usage_limit != null && ` / ${c.usage_limit}`}</span> },
    { key: "expires", label: "Expires", render: (c) => (c.expires_at ? date(c.expires_at) : "Never") },
    { key: "state", label: "Status", render: (c) => <Pill status={state(c)[0]}>{state(c)[1]}</Pill> },
    { key: "active", label: "On", render: (c) => <SwitchCell disabled={!can.change} checked={c.is_active} onChange={(v) => toggle(c, v)} label={`Enable ${c.code}`} /> },
    {
      key: "actions",
      label: "",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-1">
          <button hidden={!can.change} onClick={() => setEditing(c)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit">
            <Icon name="edit" size={16} />
          </button>
          <button hidden={!can.delete} onClick={() => setDeleting(c)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
            <Icon name="trash" size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Coupons"
        subtitle="Discount codes customers can apply at checkout."
        actions={
          <button hidden={!can.add} onClick={() => setEditing({})} className="d-btn-primary">
            <Icon name="plus" size={16} /> Create coupon
          </button>
        }
      />
      <Table columns={columns} rows={coupons} loading={loading} empty="No coupons yet. Create one to run a promotion." />
      {editing && <CouponForm item={editing} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), reload())} />}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} title={`Delete ${deleting?.code}?`} />
    </div>
  );
}

function CouponForm({ item, onClose, onSaved }) {
  const isNew = !item.id;
  const toast = useToast();
  const [form, setForm] = useState({
    code: item.code || "",
    discount_type: item.discount_type || "percent",
    value: item.value ?? "",
    min_order: item.min_order ?? 0,
    max_discount: item.max_discount ?? "",
    usage_limit: item.usage_limit ?? "",
    expires_at: item.expires_at ? item.expires_at.slice(0, 10) : "",
    is_active: item.is_active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      max_discount: form.max_discount === "" ? null : form.max_discount,
      usage_limit: form.usage_limit === "" ? null : form.usage_limit,
      expires_at: form.expires_at ? new Date(`${form.expires_at}T23:59:59`).toISOString() : null,
    };
    try {
      if (isNew) await api.post("/coupons/", payload);
      else await api.patch(`/coupons/${item.id}/`, payload);
      toast(isNew ? "Coupon created" : "Coupon updated");
      onSaved();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="max-w-lg"
      title={isNew ? "Create coupon" : `Edit ${item.code}`}
      footer={
        <>
          <button onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="coupon-form" disabled={busy} className="d-btn-primary">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="coupon-form" onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Field label="Code" className="col-span-2">
          <div className="flex gap-2">
            <input required value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="WELCOME10" className="d-input font-mono" />
            <button type="button" onClick={() => set("code", `MANOR${Math.random().toString(36).slice(2, 7).toUpperCase()}`)} className="d-btn-ghost shrink-0">
              Generate
            </button>
          </div>
        </Field>
        <Field label="Type">
          <select value={form.discount_type} onChange={(e) => set("discount_type", e.target.value)} className="d-input">
            <option value="percent">Percentage</option>
            <option value="fixed">Fixed amount (৳)</option>
          </select>
        </Field>
        <Field label={form.discount_type === "percent" ? "Percent off" : "Amount off (৳)"}>
          <input required type="number" min="0" step="0.01" max={form.discount_type === "percent" ? 100 : undefined} value={form.value} onChange={(e) => set("value", e.target.value)} className="d-input" />
        </Field>
        <Field label="Minimum order (৳)">
          <input type="number" min="0" value={form.min_order} onChange={(e) => set("min_order", e.target.value)} className="d-input" />
        </Field>
        <Field label="Max discount (৳)" hint="Optional cap for % coupons">
          <input type="number" min="0" value={form.max_discount} onChange={(e) => set("max_discount", e.target.value)} className="d-input" />
        </Field>
        <Field label="Usage limit" hint="Leave empty for unlimited">
          <input type="number" min="1" value={form.usage_limit} onChange={(e) => set("usage_limit", e.target.value)} className="d-input" />
        </Field>
        <Field label="Expires on" hint="Leave empty for no expiry">
          <input type="date" value={form.expires_at} onChange={(e) => set("expires_at", e.target.value)} className="d-input" />
        </Field>
      </form>
    </Modal>
  );
}
