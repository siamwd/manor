import { Link } from "react-router-dom";
import Icon from "../ui/Icon";
import { Price, ProductCardSkeleton } from "../ui/Primitives";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useToast } from "../../context/ToastContext";
import { cls, img } from "../../lib/format";

const hideBroken = (e) => {
  e.currentTarget.style.visibility = "hidden";
};

export default function ProductCard({ product }) {
  const { add, setOpen } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();
  const href = `/product/${product.slug || product.id}`;
  const second = product.images?.[0]?.image;
  const soldOut = product.stock === 0;
  const sizes = product.size_list || [];
  const liked = wishlist.has(product.id);

  function quickAdd(size) {
    add(product, { size, color: product.color_list?.[0] || "" });
    setOpen(true);
  }

  function toggleWish() {
    const added = wishlist.toggle(product);
    toast(added ? "Saved to your wishlist" : "Removed from wishlist");
  }

  return (
    <article className="group relative">
      <div className="relative aspect-[3/4] overflow-hidden bg-cream">
        <Link to={href} aria-label={product.name}>
          <span className="absolute inset-0 flex items-center justify-center font-display text-2xl tracking-[0.3em] text-ink/15">MANOR</span>
          <img
            onError={hideBroken}
            src={img(product.image)}
            alt={product.name}
            loading="lazy"
            className={cls(
              "absolute inset-0 h-full w-full object-cover transition duration-700 ease-out",
              second ? "group-hover:opacity-0" : "group-hover:scale-105",
            )}
          />
          {second && (
            <img
              onError={hideBroken}
              src={img(second)}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition duration-700 ease-out group-hover:scale-100 group-hover:opacity-100"
            />
          )}
        </Link>

        <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
          {soldOut ? (
            <span className="bg-white px-2.5 py-1 text-[10px] font-semibold tracking-widest text-ink uppercase">Sold out</span>
          ) : (
            <>
              {product.discount_percent > 0 && (
                <span className="bg-sale px-2.5 py-1 text-[10px] font-semibold tracking-widest text-white uppercase">
                  −{product.discount_percent}%
                </span>
              )}
              {product.is_new_arrival && (
                <span className="bg-ink px-2.5 py-1 text-[10px] font-semibold tracking-widest text-white uppercase">New</span>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={toggleWish}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:scale-110"
        >
          <Icon name="heart" size={17} filled={liked} className={liked ? "text-sale" : ""} />
        </button>

        {!soldOut && (
          <div className="absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-lg:hidden">
            {sizes.length > 0 ? (
              <div className="bg-white/95 p-3 backdrop-blur">
                <p className="mb-2 text-center text-[10px] font-semibold tracking-[0.2em] text-muted uppercase">Quick add</p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => quickAdd(s)}
                      className="min-w-9 border border-line px-2 py-1.5 text-xs font-medium transition hover:border-ink hover:bg-ink hover:text-white"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button onClick={() => quickAdd("")} className="btn-dark w-full py-3">
                Add to bag
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 space-y-1">
        {product.category_name && (
          <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{product.subcategory_name || product.category_name}</p>
        )}
        <h3 className="line-clamp-2 text-sm leading-snug font-medium text-ink sm:text-[15px]" title={product.name}>
          <Link to={href} className="hover:underline hover:underline-offset-4">
            {product.name}
          </Link>
        </h3>
        <Price price={product.price} finalPrice={product.final_price} />
        {product.color_list?.length > 1 && (
          <p className="text-xs text-muted">{product.color_list.length} colours</p>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products, loading, count = 8, className = "" }) {
  return (
    <div className={cls("grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6", className)}>
      {loading
        ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
