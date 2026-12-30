import { useState } from "react";
import { useCan } from "../context/AuthContext";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage, toFormData } from "../lib/api";
import { useApi } from "../lib/hooks";
import { useToast } from "../context/ToastContext";
import { Confirm, Field, ImageInput, Modal, PageHeader, SwitchCell, Thumb, Toggle } from "./ui";

export default function Categories() {
  const can = useCan("categories");
  const { data: categories, loading, reload, setData } = useApi("/categories/", { initial: [] });
  const [editCat, setEditCat] = useState(null);
  const [editSub, setEditSub] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function remove() {
    setBusy(true);
    try {
      await api.delete(deleting.type === "cat" ? `/categories/${deleting.item.id}/` : `/subcategory/${deleting.item.id}/`);
      toast("Deleted");
      setDeleting(null);
      reload();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(c, v) {
    setData((list) => list.map((x) => (x.id === c.id ? { ...x, is_active: v } : x)));
    try {
      await api.patch(`/categories/${c.id}/`, { is_active: v });
    } catch (err) {
      toast(errorMessage(err), "error");
      reload();
    }
  }

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organise your catalogue into categories and sub-categories. Categories appear in the store menu."
        actions={
          <button hidden={!can.add} onClick={() => setEditCat({})} className="d-btn-primary">
            <Icon name="plus" size={16} /> Add category
          </button>
        }
      />
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[1, 2].map((k) => (
            <div key={k} className="card h-56 animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="card p-16 text-center text-sm text-slate-500">No categories yet. Create your first one.</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {categories.map((c) => (
            <section key={c.id} className="card overflow-hidden">
              <div className="flex items-center gap-4 border-b border-slate-100 p-4">
                <Thumb src={c.image} className="h-16 w-16" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-slate-900">{c.name}</h2>
                  <p className="text-xs text-slate-500">
                    Menu: “{c.navbar_title || c.name}” · {c.product_count} products · /{c.slug}
                  </p>
                </div>
                <SwitchCell disabled={!can.change} checked={c.is_active} onChange={(v) => toggleActive(c, v)} label={`Show ${c.name} in store`} />
                <button hidden={!can.change} onClick={() => setEditCat(c)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit category">
                  <Icon name="edit" size={16} />
                </button>
                <button hidden={!can.delete} onClick={() => setDeleting({ type: "cat", item: c })} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete category">
                  <Icon name="trash" size={16} />
                </button>
              </div>
              <ul className="divide-y divide-slate-100">
                {c.subcategories.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                    <Thumb src={s.image} className="h-8 w-8" />
                    <span className="flex-1 text-sm">{s.name}</span>
                    <span className="text-xs text-slate-400">{s.product_count} products</span>
                    <button hidden={!can.change} onClick={() => setEditSub({ ...s, category: c.id })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Edit ${s.name}`}>
                      <Icon name="edit" size={15} />
                    </button>
                    <button hidden={!can.delete} onClick={() => setDeleting({ type: "sub", item: s })} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${s.name}`}>
                      <Icon name="trash" size={15} />
                    </button>
                  </li>
                ))}
              </ul>
              <button hidden={!can.add} onClick={() => setEditSub({ category: c.id })} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900">
                <Icon name="plus" size={15} /> Add sub-category
              </button>
            </section>
          ))}
        </div>
      )}

      {editCat && <CategoryForm item={editCat} onClose={() => setEditCat(null)} onSaved={() => (setEditCat(null), reload())} />}
      {editSub && <SubForm item={editSub} categories={categories} onClose={() => setEditSub(null)} onSaved={() => (setEditSub(null), reload())} />}
      <Confirm
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        busy={busy}
        title={`Delete ${deleting?.item.name}?`}
        text={deleting?.type === "cat" ? "This deletes the category, its sub-categories and all of their products." : "This deletes the sub-category and all of its products."}
      />
    </div>
  );
}

function CategoryForm({ item, onClose, onSaved }) {
  const isNew = !item.id;
  const toast = useToast();
  const [form, setForm] = useState({ name: item.name || "", navbar_title: item.navbar_title || "", description: item.description || "", order: item.order || 0, is_active: item.is_active ?? true, image: item.image || null });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = toFormData({ ...form, navbar_title: form.navbar_title || form.name, image: form.image instanceof File ? form.image : undefined });
      if (isNew) await api.post("/categories/", fd);
      else await api.patch(`/categories/${item.id}/`, fd);
      toast(isNew ? "Category created" : "Category updated");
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
      title={isNew ? "New category" : `Edit ${item.name}`}
      footer={
        <>
          <button onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="cat-form" disabled={busy} className="d-btn-primary">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="cat-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-[180px_1fr]">
        <ImageInput value={form.image} onChange={(f) => set("image", f)} aspect="aspect-[4/5]" />
        <div className="space-y-4">
          <Field label="Name">
            <input required maxLength={30} value={form.name} onChange={(e) => set("name", e.target.value)} className="d-input" />
          </Field>
          <Field label="Menu title" hint="Short label shown in the store navigation">
            <input maxLength={30} value={form.navbar_title} onChange={(e) => set("navbar_title", e.target.value)} placeholder={form.name} className="d-input" />
          </Field>
          <Field label="Description">
            <textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} className="d-input" />
          </Field>
          <Field label="Display order">
            <input type="number" min="0" value={form.order} onChange={(e) => set("order", e.target.value)} className="d-input" />
          </Field>
          <Toggle checked={form.is_active} onChange={(v) => set("is_active", v)} label="Visible in store" />
        </div>
      </form>
    </Modal>
  );
}

function SubForm({ item, categories, onClose, onSaved }) {
  const isNew = !item.id;
  const toast = useToast();
  const [form, setForm] = useState({ name: item.name || "", category: item.category || "", image: item.image || null });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = toFormData({ ...form, image: form.image instanceof File ? form.image : undefined });
      if (isNew) await api.post("/subcategory/", fd);
      else await api.patch(`/subcategory/${item.id}/`, fd);
      toast(isNew ? "Sub-category created" : "Sub-category updated");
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
      title={isNew ? "New sub-category" : `Edit ${item.name}`}
      footer={
        <>
          <button onClick={onClose} className="d-btn-ghost">
            Cancel
          </button>
          <button form="sub-form" disabled={busy} className="d-btn-primary">
            {busy ? <Spinner /> : "Save"}
          </button>
        </>
      }
    >
      <form id="sub-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-[140px_1fr]">
        <ImageInput value={form.image} onChange={(f) => setForm({ ...form, image: f })} />
        <div className="space-y-4">
          <Field label="Name">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="d-input" />
          </Field>
          <Field label="Parent category">
            <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="d-input">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}

