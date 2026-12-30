import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage, toFormData } from "../lib/api";
import { useApi, useDebounced } from "../lib/hooks";
import { cls, img, taka } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { Confirm, Field, ImageInput, PageHeader, Pager, SearchInput, SidePanel, SwitchCell, Table, Thumb, Toggle, usePaged } from "./ui";

const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "36", "38", "Free"];
const EMPTY = {
  name: "",
  category: "",
  price: "",
  discount_price: "",
  stock: 0,
  sizes: "S,M,L,XL",
  colors: "",
  description: "",
  fabric: "",
  care: "",
  is_available: true,
  is_new_arrival: false,
  is_featured: false,
  is_flash_sale: false,
  order: 0,
  image: null,
};

export default function Products() {
  const can = useCan("products");
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState(params.get("stock") || "");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const term = useDebounced(search);

  const { data: products, setData, loading, reload } = useApi("/products/", { params: { search: term || undefined }, initial: [] });
  const { data: categories } = useApi("/categories/", { initial: [] });

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        if (category && String(p.category_id) !== category) return false;
        if (status === "active" && !p.is_available) return false;
        if (status === "hidden" && p.is_available) return false;
        if (stock === "low" && p.stock > 5) return false;
        if (stock === "out" && p.stock !== 0) return false;
        return true;
      }),
    [products, category, status, stock],
  );
  const paged = usePaged(filtered, 12);

  async function patch(p, values) {
    setData((list) => list.map((x) => (x.id === p.id ? { ...x, ...values } : x)));
    try {
      await api.patch(`/products/${p.id}/`, values);
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/products/${deleting.id}/`);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      toast("Product deleted");
      setDeleting(null);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    {
      key: "name",
      label: "Product",
      render: (p) => (
        <div className="flex items-center gap-3">
          <Thumb src={p.image} className="h-12 w-10" />
          <div className="min-w-0">
            <button disabled={!can.change} onClick={() => setEditing(p)} className="block max-w-[260px] truncate text-left font-medium text-slate-900 enabled:hover:underline">
              {p.name}
            </button>
            <p className="text-xs text-slate-500">{p.sku}</p>
          </div>
        </div>
      ),
    },
    { key: "category", label: "Category", render: (p) => <span className="text-slate-600">{[p.category_name, p.subcategory_name].filter(Boolean).join(" / ") || "—"}</span> },
    {
      key: "price",
      label: "Price",
      render: (p) => (
        <div className="tabular-nums">
          <p className="font-medium">{taka(p.final_price)}</p>
          {p.discount_percent > 0 && <p className="text-xs text-slate-400 line-through">{taka(p.price)}</p>}
        </div>
      ),
    },
    {
      key: "stock",
      label: "Stock",
      render: (p) => (
        <span className={cls("rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums", p.stock === 0 ? "bg-red-50 text-red-700" : p.stock <= 5 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700")}>
          {p.stock === 0 ? "Out of stock" : `${p.stock} in stock`}
        </span>
      ),
    },
    {
      key: "flags",
      label: "Tags",
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.is_new_arrival && <Tag>New</Tag>}
          {p.is_featured && <Tag>Featured</Tag>}
          {p.is_flash_sale && <Tag>Flash</Tag>}
          {p.discount_percent > 0 && <Tag>−{p.discount_percent}%</Tag>}
        </div>
      ),
    },
    { key: "is_available", label: "Visible", render: (p) => <SwitchCell disabled={!can.change} checked={p.is_available} onChange={(v) => patch(p, { is_available: v })} label={`Visible: ${p.name}`} /> },
    {
      key: "actions",
      label: "",
      className: "text-right",
      render: (p) => (
        <div className="flex justify-end gap-1">
          <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="View in store" title="View in store">
            <Icon name="external" size={16} />
          </a>
          <button hidden={!can.change} onClick={() => setEditing(p)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit" title="Edit">
            <Icon name="edit" size={16} />
          </button>
          <button hidden={!can.delete} onClick={() => setDeleting(p)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete" title="Delete">
            <Icon name="trash" size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products in your catalogue`}
        actions={
          <button hidden={!can.add} onClick={() => setEditing(EMPTY)} className="d-btn-primary">
            <Icon name="plus" size={16} /> Add product
          </button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or SKU…" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="d-input w-auto" aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="d-input w-auto" aria-label="Visibility">
          <option value="">Any visibility</option>
          <option value="active">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
        <select value={stock} onChange={(e) => setStock(e.target.value)} className="d-input w-auto" aria-label="Stock">
          <option value="">Any stock</option>
          <option value="low">Low stock (≤5)</option>
          <option value="out">Out of stock</option>
        </select>
      </div>
      <Table columns={columns} rows={paged.slice} loading={loading} empty="No products match your filters." />
      <Pager {...paged} />

      {editing && (
        <ProductForm
          product={editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={(saved, isNew) => {
            setData((list) => (isNew ? [saved, ...list] : list.map((x) => (x.id === saved.id ? saved : x))));
            setEditing(null);
          }}
        />
      )}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} busy={busy} title="Delete product?" text={`“${deleting?.name}” will be permanently removed. Past orders keep their records.`} />
    </div>
  );
}

function Tag({ children }) {
  return <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-slate-600">{children}</span>;
}

function ProductForm({ product, categories, onClose, onSaved }) {
  const isNew = !product.id;
  const toast = useToast();
  const [form, setForm] = useState(() => ({ ...EMPTY, ...product, discount_price: product.discount_price ?? "", category: product.category ?? "" }));
  const [gallery, setGallery] = useState([]);
  const [existing, setExisting] = useState(product.images || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const sizes = form.sizes.split(",").map((s) => s.trim()).filter(Boolean);
  const toggleSize = (s) => set("sizes", (sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s]).join(","));

  const discount = Number(form.discount_price) && Number(form.price) ? Math.round((1 - Number(form.discount_price) / Number(form.price)) * 100) : 0;

  async function removeImage(id) {
    try {
      await api.delete(`/products/${product.id}/images/${id}/`);
      setExisting((x) => x.filter((i) => i.id !== id));
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (isNew && !(form.image instanceof File)) {
      setError("Please upload a main product image.");
      return;
    }
    setBusy(true);
    const values = {
      name: form.name,
      category: form.category || "",
      price: form.price,
      discount_price: form.discount_price === "" ? "" : form.discount_price,
      stock: form.stock,
      sizes: form.sizes,
      colors: form.colors,
      description: form.description || "",
      fabric: form.fabric || "",
      care: form.care || "",
      is_available: form.is_available,
      is_new_arrival: form.is_new_arrival,
      is_featured: form.is_featured,
      is_flash_sale: form.is_flash_sale,
      order: form.order || 0,
      image: form.image instanceof File ? form.image : undefined,
      gallery: gallery.length ? gallery : undefined,
    };
    try {
      const fd = toFormData(values);
      const { data } = isNew ? await api.post("/products/", fd) : await api.patch(`/products/${product.id}/`, fd);
      toast(isNew ? "Product created" : "Product updated");
      onSaved(data, isNew);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SidePanel
      open
      onClose={onClose}
      title={isNew ? "Add product" : "Edit product"}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="product-form" disabled={busy} className="d-btn-primary min-w-28">
            {busy ? <Spinner /> : isNew ? "Create product" : "Save changes"}
          </button>
        </div>
      }
    >
      <form id="product-form" onSubmit={submit} className="space-y-6">
        {error && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

        <div className="grid grid-cols-[140px_1fr] gap-4">
          <ImageInput label="Main image" value={form.image} onChange={(f) => set("image", f)} aspect="aspect-[3/4]" />
          <div className="space-y-4">
            <Field label="Product name">
              <input required value={form.name} onChange={(e) => set("name", e.target.value)} className="d-input" />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => set("category", e.target.value)} className="d-input" required>
                <option value="">Select a sub-category…</option>
                {categories.map((c) => (
                  <optgroup key={c.id} label={c.name}>
                    {c.subcategories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          </div>
        </div>

        <div>
          <span className="d-label">Gallery images</span>
          <div className="flex flex-wrap gap-2">
            {existing.map((i) => (
              <div key={i.id} className="group relative h-20 w-16 overflow-hidden rounded-lg bg-slate-100">
                <img src={img(i.image)} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => removeImage(i.id)} className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-white opacity-0 transition group-hover:opacity-100" aria-label="Remove image">
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
            {gallery.map((f, idx) => (
              <div key={idx} className="group relative h-20 w-16 overflow-hidden rounded-lg bg-slate-100 ring-2 ring-emerald-400">
                <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setGallery((g) => g.filter((_, i) => i !== idx))} className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-white opacity-0 transition group-hover:opacity-100" aria-label="Remove image">
                  <Icon name="x" size={16} />
                </button>
              </div>
            ))}
            <label className="flex h-20 w-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 text-slate-400 hover:border-slate-400">
              <Icon name="plus" size={18} />
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => setGallery((g) => [...g, ...Array.from(e.target.files)])} />
            </label>
          </div>
          <p className="mt-1 text-xs text-slate-400">The first gallery image is shown when shoppers hover the product.</p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Price (৳)">
            <input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} className="d-input" />
          </Field>
          <Field label="Sale price (৳)" hint={discount > 0 ? `${discount}% off` : "Optional"}>
            <input type="number" min="0" step="0.01" value={form.discount_price} onChange={(e) => set("discount_price", e.target.value)} className="d-input" />
          </Field>
          <Field label="Stock">
            <input required type="number" min="0" value={form.stock} onChange={(e) => set("stock", e.target.value)} className="d-input" />
          </Field>
        </div>

        <div>
          <span className="d-label">Sizes</span>
          <div className="flex flex-wrap gap-1.5">
            {[...new Set([...SIZE_PRESETS, ...sizes])].map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => toggleSize(s)}
                className={cls("min-w-10 rounded-md border px-2.5 py-1.5 text-xs font-medium transition", sizes.includes(s) ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-600 hover:border-slate-400")}
              >
                {s}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-400">Leave all unselected for one-size items.</p>
        </div>

        <Field label="Colours" hint="Comma separated, e.g. Black, White, Navy">
          <input value={form.colors} onChange={(e) => set("colors", e.target.value)} className="d-input" />
        </Field>

        <Field label="Description">
          <textarea rows={4} value={form.description || ""} onChange={(e) => set("description", e.target.value)} className="d-input" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Fabric">
            <input value={form.fabric || ""} onChange={(e) => set("fabric", e.target.value)} placeholder="100% cotton" className="d-input" />
          </Field>
          <Field label="Display order" hint="Lower shows first">
            <input type="number" min="0" value={form.order} onChange={(e) => set("order", e.target.value)} className="d-input" />
          </Field>
        </div>
        <Field label="Care instructions">
          <textarea rows={2} value={form.care || ""} onChange={(e) => set("care", e.target.value)} placeholder="Machine wash cold. Do not bleach." className="d-input" />
        </Field>

        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle checked={form.is_available} onChange={(v) => set("is_available", v)} label="Visible in store" description="Hidden products can't be bought" />
          <Toggle checked={form.is_new_arrival} onChange={(v) => set("is_new_arrival", v)} label="New arrival" description="Shown in New Arrivals" />
          <Toggle checked={form.is_featured} onChange={(v) => set("is_featured", v)} label="Featured" description="Highlight on the homepage" />
          <Toggle checked={form.is_flash_sale} onChange={(v) => set("is_flash_sale", v)} label="Flash sale" description="Shown in today's deals" />
        </div>
        {!isNew && (
          <Link to={`/product/${product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
            <Icon name="external" size={14} /> View in store
          </Link>
        )}
      </form>
    </SidePanel>
  );
}
