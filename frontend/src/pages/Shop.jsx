import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Breadcrumbs, EmptyState } from "../components/ui/Primitives";
import { ProductGrid } from "../components/product/ProductCard";
import Drawer from "../components/layout/Drawer";
import { useApi, useTitle } from "../lib/hooks";
import { useStore } from "../context/StoreContext";
import { cls, img } from "../lib/format";

const SORTS = [
  { value: "", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Best selling" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "36"];
const PRICES = [
  { label: "Under ৳1,000", min: "", max: "1000" },
  { label: "৳1,000 – ৳2,000", min: "1000", max: "2000" },
  { label: "৳2,000 – ৳4,000", min: "2000", max: "4000" },
  { label: "Over ৳4,000", min: "4000", max: "" },
];
const PAGE = 12;

/** Legacy URL /subcategory/:id → /category/<parent>?subcategory=id */
export function SubcategoryRedirect() {
  const { id } = useParams();
  const { data, error } = useApi(`/subcategory/${id}/`);
  if (error) return <Navigate to="/shop" replace />;
  if (!data) return <div className="min-h-[60vh]" />;
  return <Navigate to={data.category ? `/category/${data.category}?subcategory=${id}` : "/shop"} replace />;
}

export default function Shop() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { categories, loaded } = useStore();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE);

  const category = slug ? categories.find((c) => c.slug === slug || String(c.id) === slug) : null;
  const search = params.get("search") || "";

  const query = useMemo(() => {
    const q = { public: 1 };
    for (const k of ["search", "sort", "subcategory", "min_price", "max_price", "size", "on_sale", "in_stock", "is_new_arrival"]) {
      if (params.get(k)) q[k] = params.get(k);
    }
    if (slug) q.category = category ? category.id : slug;
    return q;
  }, [params, slug, category]);

  const { data: products, loading } = useApi(slug && !loaded ? null : "/products/", { params: query, initial: [] });

  useEffect(() => setVisible(PAGE), [query]);

  const title = category ? category.name : search ? `Results for “${search}”` : params.get("on_sale") ? "Sale" : params.get("sort") === "newest" ? "New arrivals" : "Shop all";
  useTitle(title);

  function setMany(values) {
    const next = new URLSearchParams(params);
    Object.entries(values).forEach(([key, value]) => {
      if (value === "" || value == null) next.delete(key);
      else next.set(key, value);
    });
    setParams(next, { replace: true });
  }
  const set = (key, value) => setMany({ [key]: value });

  function toggleList(key, value) {
    const list = (params.get(key) || "").split(",").filter(Boolean);
    const nextList = list.includes(String(value)) ? list.filter((v) => v !== String(value)) : [...list, String(value)];
    set(key, nextList.join(","));
  }

  const activeCount = ["subcategory", "min_price", "max_price", "size", "on_sale", "in_stock"].filter((k) => params.get(k)).length;
  const clearAll = () => {
    const next = new URLSearchParams();
    if (search) next.set("search", search);
    if (params.get("sort")) next.set("sort", params.get("sort"));
    setParams(next, { replace: true });
  };

  if (slug && loaded && !category) {
    return <EmptyState icon="search" title="Category not found" text="This category may have moved." action={<Link to="/shop" className="btn-dark">Shop all</Link>} />;
  }

  const subcategories = category ? category.subcategories || [] : categories.flatMap((c) => c.subcategories || []);

  const filters = (
    <FilterPanel
      params={params}
      set={set}
      setMany={setMany}
      toggleList={toggleList}
      subcategories={subcategories}
      categories={category ? [] : categories}
    />
  );

  return (
    <div>
      {/* Header */}
      <div className={cls("relative overflow-hidden", category?.image ? "bg-ink text-white" : "bg-cream")}>
        {category?.image && <img src={img(category.image)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="container-x relative py-14 lg:py-20">
          <div className={category?.image ? "[&_a]:text-white/70 [&_span]:text-white" : ""}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, ...(category ? [{ label: "Shop", to: "/shop" }] : []), { label: category?.name || "Shop" }]} />
          </div>
          <h1 className="mt-4 font-display text-5xl font-semibold sm:text-6xl">{title}</h1>
          {category?.description && <p className="mt-3 max-w-xl text-sm opacity-80">{category.description}</p>}
          {category && subcategories.length > 0 && (
            <div className="no-scrollbar mt-8 -mb-2 flex gap-2 overflow-x-auto pb-2">
              <Chip active={!params.get("subcategory")} onClick={() => set("subcategory", "")} dark={!!category.image}>
                All
              </Chip>
              {subcategories.map((s) => (
                <Chip key={s.id} active={params.get("subcategory") === String(s.id)} onClick={() => set("subcategory", String(s.id))} dark={!!category.image}>
                  {s.name}
                </Chip>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="container-x py-10">
        {/* Toolbar */}
        <div className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-5">
          <div className="flex items-center gap-4">
            <button onClick={() => setFiltersOpen(true)} className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase lg:hidden">
              <Icon name="filter" size={16} /> Filters {activeCount > 0 && `(${activeCount})`}
            </button>
            <p className="text-sm text-muted">{loading ? "Loading…" : `${products.length} ${products.length === 1 ? "product" : "products"}`}</p>
            {activeCount > 0 && (
              <button onClick={clearAll} className="hidden text-xs underline underline-offset-4 lg:block">
                Clear filters
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden text-muted sm:inline">Sort by</span>
            <select value={params.get("sort") || ""} onChange={(e) => set("sort", e.target.value)} className="border-0 bg-transparent py-1 pr-6 text-sm font-medium outline-none">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28">{filters}</div>
          </aside>
          <div>
            {!loading && products.length === 0 ? (
              <EmptyState
                icon="search"
                title="Nothing matches yet"
                text="Try removing a filter or searching for something else."
                action={
                  <button onClick={clearAll} className="btn-dark">
                    Clear filters
                  </button>
                }
              />
            ) : (
              <>
                <ProductGrid products={products.slice(0, visible)} loading={loading} count={9} className="lg:grid-cols-3" />
                {!loading && visible < products.length && (
                  <div className="mt-14 flex flex-col items-center gap-4">
                    <p className="text-xs text-muted">
                      Showing {visible} of {products.length}
                    </p>
                    <div className="h-0.5 w-48 bg-line">
                      <div className="h-full bg-ink" style={{ width: `${(visible / products.length) * 100}%` }} />
                    </div>
                    <button onClick={() => setVisible((v) => v + PAGE)} className="btn-outline">
                      Load more
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        side="left"
        title="Filters"
        width="max-w-sm"
        footer={
          <div className="flex gap-3">
            <button onClick={clearAll} className="btn-outline flex-1">
              Clear
            </button>
            <button onClick={() => setFiltersOpen(false)} className="btn-dark flex-1">
              Show {products.length}
            </button>
          </div>
        }
      >
        <div className="px-6 py-4">{filters}</div>
      </Drawer>
    </div>
  );
}

function Chip({ active, onClick, children, dark }) {
  return (
    <button
      onClick={onClick}
      className={cls(
        "shrink-0 border px-4 py-2 text-xs font-medium tracking-wide transition",
        dark
          ? active
            ? "border-white bg-white text-ink"
            : "border-white/40 text-white hover:border-white"
          : active
            ? "border-ink bg-ink text-white"
            : "border-line bg-white hover:border-ink",
      )}
    >
      {children}
    </button>
  );
}

function FilterGroup({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line py-5 first:pt-0">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-xs font-semibold tracking-[0.18em] uppercase" aria-expanded={open}>
        {title}
        <Icon name={open ? "minus" : "plus"} size={14} />
      </button>
      {open && <div className="mt-4">{children}</div>}
    </div>
  );
}

function Check({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1 text-sm">
      <span className={cls("flex h-4 w-4 shrink-0 items-center justify-center border transition", checked ? "border-ink bg-ink text-white" : "border-ink/30")}>
        {checked && <Icon name="check" size={11} stroke={2.5} />}
      </span>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

function FilterPanel({ params, set, setMany, toggleList, subcategories, categories }) {
  const selectedSubs = (params.get("subcategory") || "").split(",");
  const selectedSizes = (params.get("size") || "").split(",");
  const [min, setMin] = useState(params.get("min_price") || "");
  const [max, setMax] = useState(params.get("max_price") || "");
  useEffect(() => {
    setMin(params.get("min_price") || "");
    setMax(params.get("max_price") || "");
  }, [params]);

  return (
    <div>
      {categories.length > 0 && (
        <FilterGroup title="Category">
          <div className="space-y-2">
            {categories.map((c) => (
              <Link key={c.id} to={`/category/${c.slug || c.id}`} className="flex items-center justify-between text-sm hover:underline">
                {c.name} <span className="text-xs text-muted">{c.product_count}</span>
              </Link>
            ))}
          </div>
        </FilterGroup>
      )}
      {subcategories.length > 0 && (
        <FilterGroup title="Type">
          {subcategories.map((s) => (
            <Check key={s.id} checked={selectedSubs.includes(String(s.id))} onChange={() => toggleList("subcategory", s.id)}>
              <span className="flex-1">{s.name}</span>
              <span className="text-xs text-muted">{s.product_count}</span>
            </Check>
          ))}
        </FilterGroup>
      )}
      <FilterGroup title="Size">
        <div className="grid grid-cols-4 gap-1.5">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => toggleList("size", s)}
              className={cls("border py-2 text-xs font-medium transition", selectedSizes.includes(s) ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}
            >
              {s}
            </button>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Price">
        <div className="space-y-1">
          {PRICES.map((p) => {
            const on = (params.get("min_price") || "") === p.min && (params.get("max_price") || "") === p.max;
            return (
              <Check
                key={p.label}
                checked={on}
                onChange={() => {
                  setMany({ min_price: on ? "" : p.min, max_price: on ? "" : p.max });
                }}
              >
                {p.label}
              </Check>
            );
          })}
        </div>
        <form
          className="mt-4 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setMany({ min_price: min, max_price: max });
          }}
        >
          <input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} placeholder="Min" className="input px-2 py-2" aria-label="Minimum price" />
          <span className="text-muted">–</span>
          <input value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} placeholder="Max" className="input px-2 py-2" aria-label="Maximum price" />
          <button className="btn-dark btn-sm px-3" aria-label="Apply price">
            <Icon name="arrow-right" size={14} />
          </button>
        </form>
      </FilterGroup>
      <FilterGroup title="Availability">
        <Check checked={params.get("in_stock") === "1"} onChange={() => set("in_stock", params.get("in_stock") ? "" : "1")}>
          In stock only
        </Check>
        <Check checked={params.get("on_sale") === "1"} onChange={() => set("on_sale", params.get("on_sale") ? "" : "1")}>
          On sale
        </Check>
      </FilterGroup>
    </div>
  );
}
