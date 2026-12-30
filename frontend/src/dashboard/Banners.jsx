import { useState } from "react";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage, toFormData } from "../lib/api";
import { useApi } from "../lib/hooks";
import { img } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { Confirm, Field, ImageInput, Modal, PageHeader, SwitchCell, Toggle } from "./ui";

export default function Banners() {
  const can = useCan("banners");
  const { data: banners, setData, loading, reload } = useApi("/carousels/", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function toggle(b, v) {
    setData((list) => list.map((x) => (x.id === b.id ? { ...x, is_active: v } : x)));
    try {
      await api.patch(`/carousels/${b.id}/`, { is_active: v });
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/carousels/${deleting.id}/`);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      setDeleting(null);
      toast("Banner deleted");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Homepage banners"
        subtitle="Slides shown in the hero carousel at the top of your store."
        actions={
          <button hidden={!can.add} onClick={() => setEditing({})} className="d-btn-primary">
            <Icon name="plus" size={16} /> Add banner
          </button>
        }
      />
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((k) => (
            <div key={k} className="card aspect-video animate-pulse" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <div className="card p-16 text-center text-sm text-slate-500">No banners yet. Your homepage shows a default hero until you add one.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {banners.map((b) => (
            <div key={b.id} className="card overflow-hidden">
              <div className="relative aspect-video bg-slate-100">
                <img src={img(b.image)} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="absolute inset-x-4 bottom-3 text-white">
                  <p className="font-display text-xl leading-tight font-semibold">{b.title || "Untitled"}</p>
                  <p className="line-clamp-1 text-xs text-white/80">{b.subtitle}</p>
                </div>
                <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-xs font-medium">#{b.order}</span>
              </div>
              <div className="flex items-center gap-2 p-3">
                <SwitchCell disabled={!can.change} checked={b.is_active} onChange={(v) => toggle(b, v)} label={`Show banner ${b.title}`} />
                <span className="flex-1 text-xs text-slate-500">{b.is_active ? "Live" : "Hidden"} · links to {b.link || "/shop"}</span>
                <button hidden={!can.change} onClick={() => setEditing(b)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit banner">
                  <Icon name="edit" size={16} />
                </button>
                <button hidden={!can.delete} onClick={() => setDeleting(b)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete banner">
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <BannerForm item={editing} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), reload())} />}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} title="Delete banner?" />
    </div>
  );
}

function BannerForm({ item, onClose, onSaved }) {
  const isNew = !item.id;
  const toast = useToast();
  const [form, setForm] = useState({
    title: item.title || "",
    subtitle: item.subtitle || "",
    button_text: item.button_text || "Shop now",
    link: item.link || "/shop",
    order: item.order ?? 0,
    is_active: item.is_active ?? true,
    image: item.image || null,
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (isNew && !(form.image instanceof File)) {
      toast("Please upload a banner image", "error");
      return;
    }
    setBusy(true);
    try {
      const fd = toFormData({ ...form, image: form.image instanceof File ? form.image : undefined });
      if (isNew) await api.post("/carousels/", fd);
      else await api.patch(`/carousels/${item.id}/`, fd);
      toast(isNew ? "Banner added" : "Banner updated");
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
      title={isNew ? "New banner" : "Edit banner"}
      footer={
        <>
          <button onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="banner-form" disabled={busy} className="d-btn-primary">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="banner-form" onSubmit={submit} className="space-y-4">
        <ImageInput label="Image (wide, at least 1600×800)" value={form.image} onChange={(f) => set("image", f)} aspect="aspect-[2/1]" />
        <Field label="Headline">
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="The New Season Edit" className="d-input" />
        </Field>
        <Field label="Sub-headline">
          <textarea rows={2} value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} className="d-input" />
        </Field>
        <div className="grid grid-cols-3 gap-4">
          <Field label="Button text">
            <input value={form.button_text} onChange={(e) => set("button_text", e.target.value)} className="d-input" />
          </Field>
          <Field label="Button link" hint="e.g. /shop?sort=newest">
            <input value={form.link} onChange={(e) => set("link", e.target.value)} className="d-input" />
          </Field>
          <Field label="Order">
            <input type="number" min="0" value={form.order} onChange={(e) => set("order", e.target.value)} className="d-input" />
          </Field>
        </div>
        <Toggle checked={form.is_active} onChange={(v) => set("is_active", v)} label="Show on homepage" />
      </form>
    </Modal>
  );
}
