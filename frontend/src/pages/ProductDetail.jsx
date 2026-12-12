import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Alert, Breadcrumbs, EmptyState, Price, QuantityInput, SectionHeader, Spinner, Stars } from "../components/ui/Primitives";
import { ProductGrid } from "../components/product/ProductCard";
import api, { errorMessage } from "../lib/api";
import { useApi, useTitle } from "../lib/hooks";
import { cls, date, img } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { SizeGuideTable } from "./Info";
import { freeShippingText, useStore } from "../context/StoreContext";

const COLOR_HEX = {
  black: "#111", white: "#fff", navy: "#1f2a44", blue: "#3b5b8c", grey: "#9ca3af", gray: "#9ca3af", beige: "#d8c8ae",
  cream: "#f1e9da", brown: "#6b4f3a", olive: "#6b6b3a", green: "#2f5d46", red: "#9b2c2c", maroon: "#5c1f2a", pink: "#e8b4bc",
  khaki: "#bfae84", sky: "#9cc3e6", yellow: "#e8c547", orange: "#d9822b", purple: "#5b3d7a",
};

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: product, loading, error, setData } = useApi(`/products/${slug}/`);
  useTitle(product?.name);

  if (loading) return <ProductSkeleton />;
  if (error || !product)
    return (
      <EmptyState
        icon="search"
        title="Product not found"
        text="It may be sold out or no longer available."
        action={
          <Link to="/shop" className="btn-dark">
            Continue shopping
          </Link>
        }
      />
    );

  return (
    <>
      <div className="container-x pt-6 pb-16">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            ...(product.category_name ? [{ label: product.category_name, to: `/category/${product.category_id}` }] : []),
            ...(product.subcategory_name ? [{ label: product.subcategory_name, to: `/category/${product.category_id}?subcategory=${product.category}` }] : []),
            { label: product.name },
          ]}
        />
        <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <Gallery key={product.id} product={product} />
          <BuyBox key={product.id} product={product} />
        </div>
      </div>
      <Reviews key={product.id} product={product} onChange={(rating, review_count) => setData({ ...product, rating, review_count })} />
      <Related id={product.id} />
    </>
  );
}

function Gallery({ product }) {
  const images = [product.image, ...(product.images || []).map((i) => i.image)].filter(Boolean);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);

  return (
    <div className="lg:sticky lg:top-28 lg:col-span-7 lg:self-start">
      <div className="flex flex-col-reverse gap-3 lg:flex-row">
        {images.length > 1 && (
          <div className="no-scrollbar flex gap-3 overflow-x-auto lg:w-20 lg:flex-col">
            {images.map((src, i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
                className={cls("aspect-[3/4] w-20 shrink-0 overflow-hidden bg-cream transition", i === active ? "ring-1 ring-ink ring-offset-2" : "opacity-60 hover:opacity-100")}
              >
                <img src={img(src)} alt="" onError={(e) => (e.currentTarget.style.visibility = "hidden")} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <div
          className="relative aspect-[3/4] flex-1 cursor-zoom-in overflow-hidden bg-cream"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
        >
          <span className="absolute inset-0 flex items-center justify-center font-display text-3xl tracking-[0.4em] text-ink/10" aria-hidden="true">
            MANOR
          </span>
          <img
            src={img(images[active])}
            alt={product.name}
            onError={(e) => (e.currentTarget.style.visibility = "hidden")}
            onLoad={(e) => (e.currentTarget.style.visibility = "visible")}
            className="relative h-full w-full object-cover transition-transform duration-200"
            style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
          {product.discount_percent > 0 && (
            <span className="absolute top-4 left-4 bg-sale px-3 py-1.5 text-[11px] font-semibold tracking-widest text-white uppercase">
              −{product.discount_percent}%
            </span>
          )}
          {images.length > 1 && (
            <div className="absolute inset-x-4 bottom-4 flex justify-between lg:hidden">
              <button onClick={() => setActive((active - 1 + images.length) % images.length)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90" aria-label="Previous image">
                <Icon name="chevron-left" size={18} />
              </button>
              <button onClick={() => setActive((active + 1) % images.length)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90" aria-label="Next image">
                <Icon name="chevron-right" size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BuyBox({ product }) {
  const sizes = product.size_list || [];
  const colors = product.color_list || [];
  const [size, setSize] = useState("");
  const [color, setColor] = useState(colors[0] || "");
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(0); // >0 = shown; bumps re-trigger the shake
  const [tab, setTab] = useState("details");
  const { add, setOpen } = useCart();
  const { config } = useStore();
  const free = freeShippingText(config);
  const wishlist = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const soldOut = product.stock === 0;
  const liked = wishlist.has(product.id);

  function addToBag(buyNow = false) {
    if (sizes.length && !size) {
      setSizeError((n) => n + 1);
      return;
    }
    add(product, { size, color, quantity: qty });
    if (buyNow) navigate("/checkout");
    else setOpen(true);
  }

  return (
    <div className="lg:col-span-5">
      <div className="lg:sticky lg:top-28">
        {product.subcategory_name && <p className="eyebrow">{product.subcategory_name}</p>}
        <h1 className="mt-3 font-display text-[28px] leading-tight font-semibold sm:text-4xl xl:text-[44px]">{product.name}</h1>
        <div className="mt-4 flex items-center gap-3">
          {product.review_count > 0 ? (
            <a href="#reviews" className="flex items-center gap-2 text-sm">
              <Stars value={product.rating} /> <span className="text-muted underline underline-offset-4">{product.review_count} reviews</span>
            </a>
          ) : (
            <a href="#reviews" className="text-sm text-muted underline underline-offset-4">
              Be the first to review
            </a>
          )}
          <span className="text-line">|</span>
          <span className="text-xs text-muted">SKU {product.sku}</span>
        </div>
        <Price price={product.price} finalPrice={product.final_price} size="lg" className="mt-6" />
        {product.discount_percent > 0 && <p className="mt-1 text-xs font-medium text-sale">You save {product.discount_percent}%</p>}

        {colors.length > 0 && (
          <div className="mt-8">
            <p className="label">
              Colour: <span className="font-normal normal-case tracking-normal text-muted">{color}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  title={c}
                  aria-label={c}
                  aria-pressed={color === c}
                  className={cls("h-9 w-9 rounded-full p-0.5 transition", color === c ? "ring-1 ring-ink ring-offset-2" : "ring-1 ring-line")}
                >
                  <span className="block h-full w-full rounded-full border border-black/10" style={{ background: COLOR_HEX[c.toLowerCase()] || "#ccc" }} />
                </button>
              ))}
            </div>
          </div>
        )}

        {sizes.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between">
              <p className="label">Size {size && <span className="font-normal normal-case tracking-normal text-muted">: {size}</span>}</p>
              <button onClick={() => setTab("size")} className="mb-1.5 flex items-center gap-1.5 text-xs underline underline-offset-4">
                <Icon name="ruler" size={14} /> Size guide
              </button>
            </div>
            <div key={`sizes-${sizeError}`} className={cls("flex flex-wrap gap-2", sizeError > 0 && "animate-shake")}>
              {sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setSize(s);
                    setSizeError(0);
                  }}
                  aria-pressed={size === s}
                  className={cls("h-11 min-w-12 border px-3 text-sm font-medium transition", size === s ? "border-ink bg-ink text-white" : sizeError > 0 ? "border-sale bg-red-50/60 text-sale hover:border-ink hover:text-ink" : "border-line hover:border-ink")}
                >
                  {s}
                </button>
              ))}
            </div>
            {sizeError > 0 && (
              <Alert compact className="mt-3">
                Please select a size to continue.
              </Alert>
            )}
          </div>
        )}

        <div className="mt-8">
          {soldOut ? (
            <p className="text-sm font-medium text-sale">Sold out</p>
          ) : product.stock <= 5 ? (
            <p className="flex items-center gap-2 text-sm font-medium text-bronze">
              <span className="h-2 w-2 animate-pulse rounded-full bg-bronze" /> Only {product.stock} left — order soon
            </p>
          ) : (
            <p className="flex items-center gap-2 text-sm text-success">
              <span className="h-2 w-2 rounded-full bg-success" /> In stock, ready to ship
            </p>
          )}
        </div>

        <div className="mt-4 flex gap-3">
          {!soldOut && <QuantityInput value={qty} onChange={setQty} max={product.stock} />}
          <button disabled={soldOut} onClick={() => addToBag(false)} className="btn-dark h-12 flex-1">
            <Icon name="bag" size={17} /> {soldOut ? "Sold out" : "Add to bag"}
          </button>
          <button
            onClick={() => toast(wishlist.toggle(product) ? "Saved to your wishlist" : "Removed from wishlist")}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            className="flex h-12 w-12 shrink-0 items-center justify-center border border-line transition hover:border-ink"
          >
            <Icon name="heart" size={19} filled={liked} className={liked ? "text-sale" : ""} />
          </button>
        </div>
        {!soldOut && (
          <button onClick={() => addToBag(true)} className="btn-outline mt-3 h-12 w-full">
            Buy it now
          </button>
        )}

        <div className="mt-8 grid grid-cols-3 gap-3 border-y border-line py-5 text-center text-[11px] text-ink-soft">
          <div className="flex flex-col items-center gap-2">
            <Icon name="truck" size={20} stroke={1.3} /> {free || `Delivery from ৳${config.delivery_inside}`}
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icon name="refresh" size={20} stroke={1.3} /> 7-day easy exchange
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icon name="shield" size={20} stroke={1.3} /> Cash on delivery
          </div>
        </div>

        <div className="mt-6">
          <div className="flex gap-6 border-b border-line">
            {[
              ["details", "Details"],
              ["size", "Size guide"],
              ["shipping", "Delivery"],
            ].map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cls("-mb-px border-b-2 pb-3 text-xs font-semibold tracking-[0.16em] uppercase transition", tab === k ? "border-ink" : "border-transparent text-muted hover:text-ink")}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="py-5 text-sm leading-relaxed text-ink-soft">
            {tab === "details" && (
              <div className="space-y-4">
                <p className="whitespace-pre-line">{product.description || "A considered everyday piece, cut for comfort and made to last."}</p>
                {(product.fabric || product.care) && (
                  <dl className="grid grid-cols-[90px_1fr] gap-y-2">
                    {product.fabric && (
                      <>
                        <dt className="font-medium text-ink">Fabric</dt>
                        <dd>{product.fabric}</dd>
                      </>
                    )}
                    {product.care && (
                      <>
                        <dt className="font-medium text-ink">Care</dt>
                        <dd className="whitespace-pre-line">{product.care}</dd>
                      </>
                    )}
                  </dl>
                )}
              </div>
            )}
            {tab === "size" && <SizeGuideTable compact />}
            {tab === "shipping" && (
              <ul className="list-disc space-y-2 pl-5">
                <li>Inside Dhaka: ৳{config.delivery_inside} · 1–2 working days.</li>
                <li>Outside Dhaka: ৳{config.delivery_outside} · 3–5 working days.</li>
                {free && <li>{freeShippingText(config, "Free delivery on orders over")}.</li>}
                <li>Exchange within 7 days if the item is unused with tags attached.</li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Reviews({ product, onChange }) {
  const { data: reviews, setData, loading } = useApi(`/products/${product.id}/reviews/`, { initial: [] });
  const { user } = useAuth();
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const mine = user && reviews.find((r) => r.user === user.id);
  useEffect(() => {
    if (mine) {
      setRating(mine.rating);
      setComment(mine.comment);
    }
  }, [mine]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/products/${product.id}/reviews/`, { rating, comment });
      const next = [data, ...reviews.filter((r) => r.id !== data.id)];
      setData(next);
      const avg = next.reduce((s, r) => s + r.rating, 0) / next.length;
      onChange(Math.round(avg * 10) / 10, next.length);
      setFormOpen(false);
      toast("Thank you for your review!");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((r) => r.rating === n).length }));

  return (
    <section id="reviews" className="scroll-mt-28 border-t border-line bg-cream/60 py-16 lg:py-20">
      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-3">Reviews</p>
          <h2 className="heading text-4xl">What customers say</h2>
          <div className="mt-8 flex items-end gap-4">
            <span className="font-display text-6xl font-semibold">{product.rating ? product.rating.toFixed(1) : "–"}</span>
            <div className="pb-2">
              <Stars value={product.rating} size={16} />
              <p className="mt-1 text-xs text-muted">Based on {product.review_count} reviews</p>
            </div>
          </div>
          <div className="mt-6 space-y-2">
            {dist.map((d) => (
              <div key={d.n} className="flex items-center gap-3 text-xs">
                <span className="w-3 tabular-nums">{d.n}</span>
                <Icon name="star" size={12} filled className="text-bronze" />
                <div className="h-1.5 flex-1 bg-sand">
                  <div className="h-full bg-ink" style={{ width: reviews.length ? `${(d.count / reviews.length) * 100}%` : 0 }} />
                </div>
                <span className="w-6 text-right text-muted tabular-nums">{d.count}</span>
              </div>
            ))}
          </div>
          {user ? (
            <button onClick={() => setFormOpen(!formOpen)} className="btn-dark mt-8 w-full">
              {mine ? "Edit your review" : "Write a review"}
            </button>
          ) : (
            <Link to={`/login?next=/product/${product.slug || product.id}`} className="btn-outline mt-8 w-full">
              Sign in to review
            </Link>
          )}
        </div>

        <div className="lg:col-span-8">
          {formOpen && (
            <form onSubmit={submit} className="mb-10 animate-fade-up bg-white p-6">
              <p className="label">Your rating</p>
              <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} aria-label={`${n} stars`}>
                    <Icon name="star" size={28} filled={(hover || rating) >= n} className={(hover || rating) >= n ? "text-bronze" : "text-line"} />
                  </button>
                ))}
              </div>
              <label className="label mt-5" htmlFor="review-comment">
                Your review
              </label>
              <textarea id="review-comment" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} className="input" placeholder="How was the fit, fabric and quality?" />
              <div className="mt-4 flex gap-3">
                <button disabled={busy} className="btn-dark">
                  {busy ? <Spinner /> : "Submit review"}
                </button>
                <button type="button" onClick={() => setFormOpen(false)} className="btn-outline">
                  Cancel
                </button>
              </div>
            </form>
          )}
          {loading ? (
            <Spinner />
          ) : reviews.length === 0 ? (
            <p className="text-sm text-muted">No reviews yet. Bought this? Share your thoughts.</p>
          ) : (
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{r.user_name.slice(0, 1).toUpperCase()}</span>
                      <div>
                        <p className="text-sm font-medium">{r.user_name}</p>
                        <Stars value={r.rating} size={12} />
                      </div>
                    </div>
                    <span className="text-xs text-muted">{date(r.created_at)}</span>
                  </div>
                  {r.comment && <p className="mt-3 text-sm leading-relaxed text-ink-soft">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function Related({ id }) {
  const { data, loading } = useApi(`/products/${id}/related/`, { initial: [] });
  if (!loading && !data.length) return null;
  return (
    <section className="container-x pt-20">
      <SectionHeader eyebrow="Complete the look" title="You may also like" />
      <ProductGrid products={data.slice(0, 4)} loading={loading} count={4} />
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x grid gap-10 py-10 lg:grid-cols-12 lg:gap-16">
      <div className="skeleton aspect-[3/4] lg:col-span-7" />
      <div className="space-y-4 lg:col-span-5">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-10 w-3/4" />
        <div className="skeleton h-6 w-32" />
        <div className="skeleton mt-10 h-12 w-full" />
        <div className="skeleton h-12 w-full" />
      </div>
    </div>
  );
}
