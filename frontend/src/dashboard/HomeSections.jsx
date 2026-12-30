import { useState } from "react";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import { useToast } from "../context/ToastContext";
import api, { errorMessage } from "../lib/api";
import { cls } from "../lib/format";
import { useApi } from "../lib/hooks";
import { Confirm, Field, Modal, SearchInput, SwitchCell, Thumb } from "./ui";

const MAX_PRODUCTS = 48;

const KINDS = {
  marquee: { name: "Scrolling text strip", hint: "Edit the phrases in “Scrolling text strip” below" },
  categories: { name: "Shop by category", hint: "Your active categories", heading: true },
  new_arrivals: { name: "New arrivals", heading: true, products: true, auto: "Automatic — products marked “New arrival”, otherwise the newest" },
  promos: { name: "Promo banners", hint: "Edit the images in “Promo banners” below" },
  flash_sale: { name: "Flash sale", heading: true, products: true, auto: "Automatic — products marked “Flash sale”, otherwise discounted ones" },
  best_sellers: { name: "Best sellers", heading: true, products: true, auto: "Automatic — most sold products" },
  video: { name: "Homepage video", hint: "Set the YouTube link in “Homepage video” below", heading: true },
  features: { name: "Store features", hint: "Delivery, exchange, secure checkout, support" },
  newsletter: { name: "Newsletter", hint: "Email sign-up box" },
  custom: { name: "Custom section", heading: true, products: true },
};

const SOURCES = [
  ["manual", "Choose products myself"],
  ["category", "All from one category"],
  ["newest", "Newest products"],
  ["popular", "Most sold products"],
  ["on_sale", "Discounted products"],
  ["featured", "Featured products"],
];

function describe(section, categories) {
  const kind = KINDS[section.kind];
  if (!kind.products) return kind.hint;
  if (section.source === "manual") return `${section.product_ids.length} hand-picked products`;
  const upTo = `up to ${section.limit} products`;
  if (section.source === "auto") return `Automatic · ${upTo}`;
  if (section.source === "category") {
    const category = categories.find((c) => c.id === section.category);
    return category ? `${category.name} · ${upTo}` : "Category was deleted — edit this section";
  }
  return `${SOURCES.find(([value]) => value === section.source)?.[1]} · ${upTo}`;
}

export default function HomeSections() {
  const can = useCan("homepage");
  const { data: sections, setData, loading, error, reload } = useApi("/home-sections/", { initial: [] });
  const { data: categories } = useApi("/categories/", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(false);
  const toast = useToast();

  async function move(index, dir) {
    const list = [...sections];
    [list[index], list[index + dir]] = [list[index + dir], list[index]];
    setData(list);
    setMoving(true);
    try {
      await api.post("/home-sections/reorder/", { ids: list.map((s) => s.id) });
    } catch (err) {
      toast(errorMessage(err), "error");
      await reload();
    } finally {
      setMoving(false);
    }
  }

  async function toggle(section, is_active) {
    setData((list) => list.map((s) => (s.id === section.id ? { ...s, is_active } : s)));
    try {
      await api.patch(`/home-sections/${section.id}/`, { is_active });
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/home-sections/${deleting.id}/`);
      setData((list) => list.filter((s) => s.id !== deleting.id));
      setDeleting(null);
      toast("Section deleted");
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
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="layers" size={17} /> Home page sections
          </h2>
          <p className="text-xs text-slate-500">Top to bottom, as on your store (below the hero slider). Use the arrows to move a section, the switch to hide it.</p>
        </div>
        <button hidden={!can.add} onClick={() => setEditing({ kind: "custom" })} className="d-btn-primary">
          <Icon name="plus" size={16} /> Add section
        </button>
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {loading && !sections.length && <li className="px-4 py-6 text-center text-sm text-slate-500">Loading…</li>}
        {error && <li className="px-4 py-6 text-center text-sm text-red-600">{errorMessage(error)}</li>}
        {sections.map((s, i) => {
          const kind = KINDS[s.kind];
          const name = s.kind === "custom" ? s.title : kind.name;
          return (
            <li key={s.id} className={cls("flex items-center gap-3 px-3 py-2.5", !s.is_active && "bg-slate-50")}>
              <div className="flex">
                <button hidden={!can.change} onClick={() => move(i, -1)} disabled={moving || i === 0} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30" aria-label={`Move ${name} up`}>
                  <Icon name="chevron-up" size={16} />
                </button>
                <button hidden={!can.change} onClick={() => move(i, 1)} disabled={moving || i === sections.length - 1} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30" aria-label={`Move ${name} down`}>
                  <Icon name="chevron-down" size={16} />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className={cls("truncate text-sm font-medium", !s.is_active && "text-slate-400")}>
                  {name}
                  {s.kind === "custom" && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-500">Custom</span>}
                </p>
                <p className="truncate text-xs text-slate-500">{describe(s, categories)}</p>
              </div>
              <SwitchCell disabled={!can.change} checked={s.is_active} onChange={(v) => toggle(s, v)} label={`Show ${name}`} />
              <button hidden={!can.change} onClick={() => setEditing(s)} className={cls("rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700", !kind.heading && "invisible")} aria-label={`Edit ${name}`}>
                <Icon name="edit" size={15} />
              </button>
              <button hidden={!can.delete} onClick={() => setDeleting(s)} className={cls("rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600", s.kind !== "custom" && "invisible")} aria-label={`Delete ${name}`}>
                <Icon name="trash" size={15} />
              </button>
            </li>
          );
        })}
      </ul>

      {editing && (
        <SectionForm
          section={editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      <Confirm
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        busy={busy}
        title="Delete section?"
        text={`“${deleting?.title}” will be removed from the home page. The products stay in your store.`}
      />
    </section>
  );
}

function SectionForm({ section, categories, onClose, onSaved }) {
  const kind = KINDS[section.kind];
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: section.title || "",
    eyebrow: section.eyebrow || "",
    source: section.source || "manual",
    category: section.category || "",
    limit: section.limit || 8,
    product_ids: section.product_ids || [],
  });
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function save(e) {
    e.preventDefault();
    if (kind.products && form.source === "manual" && !form.product_ids.length) {
      toast("Select at least one product", "error");
      return;
    }
    const payload = { title: form.title.trim(), eyebrow: form.eyebrow.trim() };
    if (kind.products) {
      payload.source = form.source;
      payload.product_ids = form.product_ids;
      payload.category = form.category || null;
      payload.limit = Number(form.limit) || 8;
    }
    setBusy(true);
    try {
      if (section.id) await api.patch(`/home-sections/${section.id}/`, payload);
      else await api.post("/home-sections/", payload);
      toast(section.id ? "Section saved" : "Section added at the bottom — move it up with the arrows");
      onSaved();
    } catch (err) {
      toast(errorMessage(err), "error");
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={section.id ? `Edit ${section.kind === "custom" ? section.title : kind.name}` : "Add section"}
      footer={
        <>
          <button type="button" onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="home-section-form" disabled={busy} className="d-btn-primary min-w-24">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="home-section-form" onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <input required maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Winter collection" className="d-input" aria-label="Title" />
          </Field>
          <Field label="Small text above the title" hint="Optional">
            <input maxLength={60} value={form.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} placeholder="e.g. Stay warm" className="d-input" aria-label="Small text above the title" />
          </Field>
        </div>

        {kind.products && (
          <>
            <Field label="Which products?">
              <select value={form.source} onChange={(e) => set("source", e.target.value)} className="d-input" aria-label="Which products?">
                {kind.auto && <option value="auto">{kind.auto}</option>}
                {SOURCES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            {form.source === "category" && (
              <Field label="Category">
                <select required value={form.category} onChange={(e) => set("category", e.target.value)} className="d-input" aria-label="Category">
                  <option value="">Select a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            {form.source === "manual" ? (
              <ProductPicker value={form.product_ids} onChange={(ids) => set("product_ids", ids)} />
            ) : (
              <Field label="How many products to show" hint={`1 to ${MAX_PRODUCTS}. Fewer appear if there are not enough matching products.`}>
                <input type="number" required min="1" max={MAX_PRODUCTS} value={form.limit} onChange={(e) => set("limit", e.target.value)} className="d-input" aria-label="How many products to show" />
              </Field>
            )}
          </>
        )}
      </form>
    </Modal>
  );
}

/** Pick products and set the order they appear in. */
function ProductPicker({ value, onChange }) {
  const { data: products, loading, error } = useApi("/products/", { initial: [] });
  const [search, setSearch] = useState("");

  const byId = new Map(products.map((p) => [p.id, p]));
  const selected = value.map((id) => byId.get(id)).filter(Boolean);
  const term = search.trim().toLowerCase();
  const matches = products.filter((p) => !term || [p.name, p.sku, p.category_name, p.subcategory_name].some((t) => t?.toLowerCase().includes(term)));
  const full = value.length >= MAX_PRODUCTS;

  function move(index, dir) {
    // Swap inside the full list so products this user cannot see stay selected.
    const ids = [...value];
    const a = ids.indexOf(selected[index].id);
    const b = ids.indexOf(selected[index + dir].id);
    [ids[a], ids[b]] = [ids[b], ids[a]];
    onChange(ids);
  }
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  if (loading) return <div className="h-40 animate-pulse rounded-xl bg-slate-50" />;
  if (error) return <p className="text-sm text-red-600">{errorMessage(error)}</p>;

  return (
    <div className="space-y-4">
      <div>
        <p className="d-label">Selected products ({selected.length})</p>
        <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
          {!selected.length && <li className="px-4 py-5 text-center text-sm text-slate-500">Tick products in the list below.</li>}
          {selected.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2 px-3 py-2">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30" aria-label={`Move ${p.name} up`}>
                <Icon name="chevron-up" size={14} />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === selected.length - 1} className="rounded p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30" aria-label={`Move ${p.name} down`}>
                <Icon name="chevron-down" size={14} />
              </button>
              <Thumb src={p.image} className="h-8 w-8" />
              <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
              {!p.is_available && <span className="text-xs text-amber-600">Hidden on store</span>}
              <button type="button" onClick={() => toggle(p.id)} className="rounded p-1 text-slate-400 hover:text-red-600" aria-label={`Remove ${p.name}`}>
                <Icon name="x" size={14} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, SKU, category…" />
        <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
          {!matches.length && <li className="px-4 py-5 text-center text-sm text-slate-500">No products found.</li>}
          {matches.map((p) => {
            const checked = value.includes(p.id);
            return (
              <li key={p.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                  <input type="checkbox" checked={checked} disabled={!checked && full} onChange={() => toggle(p.id)} />
                  <Thumb src={p.image} className="h-8 w-8" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{p.name}</span>
                    <span className="block truncate text-xs text-slate-500">{[p.category_name, p.subcategory_name].filter(Boolean).join(" / ")}</span>
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">৳{Number(p.final_price).toLocaleString("en-IN")}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {full && <p className="mt-1 text-xs text-slate-500">You can select up to {MAX_PRODUCTS} products.</p>}
      </div>
    </div>
  );
}
