import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../ui/Icon";
import { Price, Spinner } from "../ui/Primitives";
import api from "../../lib/api";
import { useDebounced, useLockBody } from "../../lib/hooks";
import { img } from "../../lib/format";
import { useStore } from "../../context/StoreContext";

const TRENDING = ["Shirt", "Panjabi", "T-shirt", "Denim", "Polo"];

export default function SearchOverlay({ open, onClose }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const term = useDebounced(q.trim(), 250);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { categories } = useStore();
  useLockBody(open);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    else setQ("");
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!term) {
      setResults([]);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .get("/products/", { params: { search: term, limit: 6, public: 1 } })
      .then((r) => active && setResults(r.data))
      .catch(() => active && setResults([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [term]);

  function submit(e) {
    e.preventDefault();
    if (!q.trim()) return;
    onClose();
    navigate(`/shop?search=${encodeURIComponent(q.trim())}`);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Search">
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onClose} />
      <div className="relative max-h-[90vh] animate-fade-up overflow-y-auto bg-white shadow-2xl">
        <div className="container-x py-6 sm:py-10">
          <form onSubmit={submit} className="flex items-center gap-4 rounded-2xl border border-line bg-cream/70 px-5 py-4 shadow-[0_12px_32px_-24px_rgba(17,17,17,.45)] transition focus-within:border-bronze/50 focus-within:bg-white focus-within:shadow-[0_14px_36px_-22px_rgba(124,90,55,.45)]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-bronze-dark shadow-sm">
              <Icon name="search" size={22} />
            </span>
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search for shirts, panjabi, denim…"
              className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-muted/60 sm:text-4xl"
              aria-label="Search products"
            />
            {loading && <Spinner />}
            <button type="button" onClick={onClose} aria-label="Close search" className="rounded-full p-2 transition hover:bg-white hover:text-bronze-dark">
              <Icon name="x" size={24} />
            </button>
          </form>

          {!term ? (
            <div className="grid gap-10 py-8 sm:grid-cols-2">
              <div>
                <p className="eyebrow mb-4">Trending searches</p>
                <div className="flex flex-wrap gap-2">
                  {TRENDING.map((t) => (
                    <button key={t} onClick={() => setQ(t)} className="rounded-full border border-line bg-white px-4 py-2 text-sm transition hover:border-bronze/50 hover:bg-cream hover:text-bronze-dark">
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="eyebrow mb-4">Shop by category</p>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {categories.map((c) => (
                    <Link key={c.id} to={`/category/${c.slug || c.id}`} onClick={onClose} className="link-underline text-[15px]">
                      {c.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8">
              {!loading && results.length === 0 ? (
                <p className="text-sm text-muted">No products found for “{term}”. Try a different word.</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
                    {results.map((p) => (
                      <Link key={p.id} to={`/product/${p.slug || p.id}`} onClick={onClose} className="group">
                        <div className="aspect-[3/4] overflow-hidden bg-cream">
                          <img src={img(p.image)} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        </div>
                        <p className="mt-2 line-clamp-1 text-sm font-medium">{p.name}</p>
                        <Price price={p.price} finalPrice={p.final_price} />
                      </Link>
                    ))}
                  </div>
                  {results.length > 0 && (
                    <button onClick={submit} className="btn-outline btn-sm mt-8">
                      See all results <Icon name="arrow-right" size={14} />
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
