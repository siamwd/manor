import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage, toFormData } from "../lib/api";
import { useApi } from "../lib/hooks";
import { cls, img } from "../lib/format";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import HomeSections from "./HomeSections";
import { Confirm, Field, ImageInput, Modal, PageHeader, SwitchCell, Toggle } from "./ui";

export default function HomePage() {
  const banners = useCan("banners");
  return (
    <div>
      <PageHeader
        title="Home page"
        subtitle="Sections, free delivery, announcements and promo banners shown on your storefront."
        actions={
          <>
            <Link hidden={!banners.view} to="/dashboard/banners" className="d-btn-ghost">
              <Icon name="image" size={16} /> Hero slides
            </Link>
            <a href="/" target="_blank" rel="noreferrer" className="d-btn-ghost">
              <Icon name="external" size={16} /> Preview store
            </a>
          </>
        }
      />
      <div className="space-y-6">
        <HomeSections />
        <DeliverySettings />
        <HomeVideoSettings />
        <div className="grid gap-6 xl:grid-cols-2">
          <Announcements placement="topbar" title="Top announcement bar" hint="Rotating messages in the black bar above the menu." />
          <Announcements placement="marquee" title="Scrolling text strip" hint="Short phrases scrolling under the hero slider." />
        </div>
        <Promos />
      </div>
    </div>
  );
}

function HomeVideoSettings() {
  const can = useCan("homepage");
  const { config, loaded, reloadConfig } = useStore();
  const toast = useToast();
  const [videoUrl, setVideoUrl] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loaded && videoUrl === null) setVideoUrl(config.youtube_video_url || "");
  }, [config.youtube_video_url, loaded, videoUrl]);

  if (videoUrl === null) return null;

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch("/store-config/", { youtube_video_url: videoUrl.trim() });
      await reloadConfig();
      toast("Homepage video saved");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="card p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="youtube" size={17} /> Homepage video
          </h2>
          <p className="text-xs text-slate-500">Move it up or down in Home page sections above. Visitors can play it here without leaving your store.</p>
        </div>
        <button hidden={!can.change} disabled={busy} className="d-btn-primary min-w-24">
          {busy ? <Spinner /> : "Save"}
        </button>
      </div>
      <Field label="YouTube video link" hint="Paste a YouTube watch, youtu.be, Shorts, or live link. Leave empty to hide the video.">
        <input
          type="url"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className="d-input"
        />
      </Field>
    </form>
  );
}

/* ---------------- DELIVERY ---------------- */

function DeliverySettings() {
  const can = useCan("homepage");
  const { config, reloadConfig } = useStore();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [freeOn, setFreeOn] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (form) return;
    setForm({
      free_shipping_threshold: config.free_shipping_threshold || 3000,
      delivery_charge_inside: config.delivery_inside,
      delivery_charge_outside: config.delivery_outside,
      support_phone: config.support_phone || "",
      support_email: config.support_email || "",
    });
    setFreeOn(Number(config.free_shipping_threshold) > 0);
  }, [config, form]);

  if (!form) return null;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch("/store-config/", { ...form, free_shipping_threshold: freeOn ? form.free_shipping_threshold || 0 : 0 });
      await reloadConfig();
      toast("Delivery settings saved — live on the store now");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const threshold = Number(form.free_shipping_threshold || 0);

  return (
    <form onSubmit={save} className="card p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="truck" size={17} /> Delivery & free shipping
          </h2>
          <p className="text-xs text-slate-500">Used at checkout and in every “free delivery” message on the store.</p>
        </div>
        <button hidden={!can.change} disabled={busy} className="d-btn-primary min-w-24">
          {busy ? <Spinner /> : "Save"}
        </button>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div className="space-y-3">
          <Toggle checked={freeOn} onChange={setFreeOn} label="Offer free delivery" description="Free when the order total reaches the amount below" />
          {freeOn && (
            <Field label="Free delivery on orders from (৳)">
              <input type="number" min="1" required value={form.free_shipping_threshold} onChange={(e) => set("free_shipping_threshold", e.target.value)} className="d-input" />
            </Field>
          )}
        </div>
        <Field label="Delivery charge inside Dhaka (৳)">
          <input type="number" min="0" required value={form.delivery_charge_inside} onChange={(e) => set("delivery_charge_inside", e.target.value)} className="d-input" />
        </Field>
        <Field label="Delivery charge outside Dhaka (৳)">
          <input type="number" min="0" required value={form.delivery_charge_outside} onChange={(e) => set("delivery_charge_outside", e.target.value)} className="d-input" />
        </Field>
        <Field label="Support phone" className="lg:col-start-2">
          <input value={form.support_phone} onChange={(e) => set("support_phone", e.target.value)} className="d-input" />
        </Field>
        <Field label="Support email">
          <input type="email" value={form.support_email} onChange={(e) => set("support_email", e.target.value)} className="d-input" />
        </Field>
      </div>
      <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        Customers will see:{" "}
        <b>{freeOn && threshold ? `Free delivery on orders over ৳${threshold.toLocaleString("en-IN")}` : "No free delivery offer"}</b> · Inside Dhaka ৳{form.delivery_charge_inside || 0} · Outside Dhaka ৳
        {form.delivery_charge_outside || 0}. Update your announcement texts below if they mention the old amount.
      </p>
    </form>
  );
}

/* ---------------- ANNOUNCEMENTS ---------------- */

function Announcements({ placement, title, hint }) {
  const can = useCan("homepage");
  const { data, setData, loading, reload } = useApi("/announcements/", { initial: [] });
  const { reloadConfig } = useStore();
  const toast = useToast();
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const items = data.filter((a) => a.placement === placement);
  const refresh = async () => {
    await reload();
    reloadConfig();
  };

  async function add(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const order = items.length ? Math.max(...items.map((i) => i.order)) + 1 : 0;
      await api.post("/announcements/", { text: text.trim(), link: link.trim(), placement, order, is_active: true });
      setText("");
      setLink("");
      refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function patch(a, values) {
    setData((list) => list.map((x) => (x.id === a.id ? { ...x, ...values } : x)));
    try {
      await api.patch(`/announcements/${a.id}/`, values);
      reloadConfig();
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function move(index, dir) {
    const list = [...items];
    const j = index + dir;
    if (j < 0 || j >= list.length) return;
    [list[index], list[j]] = [list[j], list[index]];
    const updates = list.map((a, i) => ({ ...a, order: i }));
    setData((all) => all.map((x) => updates.find((u) => u.id === x.id) || x));
    try {
      await Promise.all(updates.map((a) => api.patch(`/announcements/${a.id}/`, { order: a.order })));
      reloadConfig();
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    await patch(editing, { text: editing.text, link: editing.link });
    setEditing(null);
    toast("Announcement updated");
  }

  async function remove() {
    try {
      await api.delete(`/announcements/${deleting.id}/`);
      setDeleting(null);
      refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <section className="card p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mb-4 text-xs text-slate-500">{hint}</p>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {loading && <li className="px-4 py-6 text-center text-sm text-slate-500">Loading…</li>}
        {!loading && !items.length && <li className="px-4 py-6 text-center text-sm text-slate-500">Nothing yet — this section is hidden on the store.</li>}
        {items.map((a, i) => (
          <li key={a.id} className={cls("flex items-center gap-2 px-3 py-2.5", !a.is_active && "bg-slate-50")}>
            <div className="flex flex-col">
              <button hidden={!can.change} onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-30" aria-label="Move up">
                <Icon name="chevron-up" size={14} />
              </button>
              <button hidden={!can.change} onClick={() => move(i, 1)} disabled={i === items.length - 1} className="rounded p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-30" aria-label="Move down">
                <Icon name="chevron-down" size={14} />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <p className={cls("truncate text-sm", !a.is_active && "text-slate-400 line-through")}>{a.text}</p>
              {a.link && <p className="truncate text-xs text-slate-400">→ {a.link}</p>}
            </div>
            <SwitchCell disabled={!can.change} checked={a.is_active} onChange={(v) => patch(a, { is_active: v })} label={`Show “${a.text}”`} />
            <button hidden={!can.change} onClick={() => setEditing({ ...a })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit">
              <Icon name="edit" size={15} />
            </button>
            <button hidden={!can.delete} onClick={() => setDeleting(a)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
              <Icon name="trash" size={15} />
            </button>
          </li>
        ))}
      </ul>

      <form hidden={!can.add} onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={160} placeholder={placement === "topbar" ? "e.g. Eid sale — up to 50% off" : "e.g. New collection"} className="d-input" aria-label="Announcement text" />
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (optional)" className="d-input" aria-label="Link" />
        <button disabled={busy || !text.trim()} className="d-btn-primary">
          <Icon name="plus" size={15} /> Add
        </button>
      </form>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          size="max-w-md"
          title="Edit announcement"
          footer={
            <>
              <button onClick={() => setEditing(null)} className="d-btn-ghost">
                Cancel
              </button>
              <button form={`ann-${editing.id}`} className="d-btn-primary">
                Save
              </button>
            </>
          }
        >
          <form id={`ann-${editing.id}`} onSubmit={saveEdit} className="space-y-4">
            <Field label="Text">
              <input required maxLength={160} value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} className="d-input" />
            </Field>
            <Field label="Link" hint="Optional, e.g. /shop?on_sale=1">
              <input value={editing.link} onChange={(e) => setEditing({ ...editing, link: e.target.value })} className="d-input" />
            </Field>
          </form>
        </Modal>
      )}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete announcement?" text={deleting?.text} />
    </section>
  );
}

/* ---------------- PROMO BANNERS ---------------- */

function Promos() {
  const can = useCan("homepage");
  const { data: promos, setData, loading, reload } = useApi("/promos/", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function toggle(p, v) {
    setData((list) => list.map((x) => (x.id === p.id ? { ...x, is_active: v } : x)));
    try {
      await api.patch(`/promos/${p.id}/`, { is_active: v });
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/promos/${deleting.id}/`);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      setDeleting(null);
      toast("Promo deleted");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Promo banners</h2>
          <p className="text-xs text-slate-500">Large image ads (1–3 look best). Change their position in Home page sections above. Without any, your first two categories are shown.</p>
        </div>
        <button hidden={!can.add} onClick={() => setEditing({})} className="d-btn-primary">
          <Icon name="plus" size={16} /> Add promo
        </button>
      </div>
      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-50" />
      ) : !promos.length ? (
        <div className="rounded-xl border-2 border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">No promo banners yet.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {promos.map((p) => (
            <div key={p.id} className={cls("overflow-hidden rounded-xl border border-slate-200", !p.is_active && "opacity-60")}>
              <div className="relative aspect-[4/3] bg-slate-900">
                <img src={img(p.image)} alt="" className="h-full w-full object-cover opacity-80" />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white">
                  {p.eyebrow && <p className="text-[10px] font-semibold tracking-[0.25em] uppercase">{p.eyebrow}</p>}
                  <p className="mt-1 font-display text-3xl font-semibold">{p.title}</p>
                  {p.subtitle && <p className="mt-1 text-xs text-white/80">{p.subtitle}</p>}
                </div>
                <span className="absolute top-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-xs font-medium">#{p.order}</span>
              </div>
              <div className="flex items-center gap-2 p-3">
                <SwitchCell disabled={!can.change} checked={p.is_active} onChange={(v) => toggle(p, v)} label={`Show ${p.title}`} />
                <span className="flex-1 truncate text-xs text-slate-500">→ {p.link || "/shop"}</span>
                <button hidden={!can.change} onClick={() => setEditing(p)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit promo">
                  <Icon name="edit" size={16} />
                </button>
                <button hidden={!can.delete} onClick={() => setDeleting(p)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete promo">
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <PromoForm item={editing} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), reload())} />}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} title="Delete promo banner?" />
    </section>
  );
}

function PromoForm({ item, onClose, onSaved }) {
  const isNew = !item.id;
  const toast = useToast();
  const [form, setForm] = useState({
    eyebrow: item.eyebrow || "",
    title: item.title || "",
    subtitle: item.subtitle || "",
    button_text: item.button_text || "Discover",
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
      toast("Please upload an image", "error");
      return;
    }
    setBusy(true);
    try {
      const fd = toFormData({ ...form, image: form.image instanceof File ? form.image : undefined });
      if (isNew) await api.post("/promos/", fd);
      else await api.patch(`/promos/${item.id}/`, fd);
      toast(isNew ? "Promo added" : "Promo updated");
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
      title={isNew ? "New promo banner" : "Edit promo banner"}
      footer={
        <>
          <button onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="promo-form" disabled={busy} className="d-btn-primary">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="promo-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-[200px_1fr]">
        <ImageInput value={form.image} onChange={(f) => set("image", f)} aspect="aspect-[4/3]" />
        <div className="space-y-4">
          <Field label="Small heading" hint="e.g. Limited time">
            <input maxLength={60} value={form.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} className="d-input" />
          </Field>
          <Field label="Title">
            <input required maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Up to 40% off" className="d-input" />
          </Field>
          <Field label="Subtitle">
            <input maxLength={200} value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} className="d-input" />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Button text">
              <input value={form.button_text} onChange={(e) => set("button_text", e.target.value)} className="d-input" />
            </Field>
            <Field label="Link">
              <input value={form.link} onChange={(e) => set("link", e.target.value)} placeholder="/shop?on_sale=1" className="d-input" />
            </Field>
            <Field label="Order">
              <input type="number" min="0" value={form.order} onChange={(e) => set("order", e.target.value)} className="d-input" />
            </Field>
          </div>
          <Toggle checked={form.is_active} onChange={(v) => set("is_active", v)} label="Show on home page" />
        </div>
      </form>
    </Modal>
  );
}
