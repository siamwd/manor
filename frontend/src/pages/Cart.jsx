import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { EmptyState, QuantityInput } from "../components/ui/Primitives";
import { FreeShippingBar } from "../components/layout/CartDrawer";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { img, taka } from "../lib/format";
import { useTitle } from "../lib/hooks";

export default function Cart() {
  useTitle("Your bag");
  const { items, subtotal, savings, count, update, remove, add } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();

  if (!items.length)
    return (
      <EmptyState
        title="Your bag is empty"
        text="Discover new arrivals and timeless essentials."
        action={
          <Link to="/shop" className="btn-dark">
            Start shopping
          </Link>
        }
      />
    );

  function saveForLater(item) {
    if (!wishlist.has(item.id)) wishlist.toggle({ ...item, price: item.originalPrice, final_price: item.price });
    remove(item.key);
    toast("Moved to wishlist", "success", {
      action: { label: "Undo", onClick: () => add({ ...item, final_price: item.price, price: item.originalPrice }, item) },
    });
  }

  return (
    <div className="container-x py-12 lg:py-16">
      <h1 className="heading">
        Your bag <span className="text-2xl text-muted">({count})</span>
      </h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="hidden grid-cols-12 border-b border-line pb-3 text-xs font-semibold tracking-[0.16em] text-muted uppercase md:grid">
            <span className="col-span-6">Product</span>
            <span className="col-span-3 text-center">Quantity</span>
            <span className="col-span-3 text-right">Total</span>
          </div>
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.key} className="grid grid-cols-12 items-center gap-4 py-6">
                <div className="col-span-12 flex gap-5 md:col-span-6">
                  <Link to={`/product/${item.slug}`} className="h-32 w-24 shrink-0 overflow-hidden bg-cream">
                    <img src={img(item.image)} alt={item.name} className="h-full w-full object-cover" />
                  </Link>
                  <div className="flex flex-col">
                    <Link to={`/product/${item.slug}`} className="font-medium hover:underline">
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm text-muted">{[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(" · ")}</p>
                    <p className="mt-1 text-sm">
                      {taka(item.price)}
                      {item.originalPrice > item.price && <span className="ml-2 text-muted line-through">{taka(item.originalPrice)}</span>}
                    </p>
                    <div className="mt-auto flex gap-4 pt-3 text-xs">
                      <button onClick={() => saveForLater(item)} className="underline underline-offset-4 hover:text-muted">
                        Save for later
                      </button>
                      <button onClick={() => remove(item.key)} className="underline underline-offset-4 hover:text-muted">
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
                <div className="col-span-6 md:col-span-3 md:text-center">
                  <QuantityInput value={item.quantity} max={item.stock} onChange={(q) => update(item.key, q)} />
                </div>
                <p className="col-span-6 text-right font-semibold md:col-span-3">{taka(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <Link to="/shop" className="mt-6 inline-flex items-center gap-2 text-sm font-medium">
            <Icon name="arrow-left" size={16} /> Continue shopping
          </Link>
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-28 bg-cream p-6 lg:p-8">
            <h2 className="text-sm font-semibold tracking-[0.18em] uppercase">Order summary</h2>
            <div className="mt-6">
              <FreeShippingBar />
            </div>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{taka(subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-sale">
                  <dt>You save</dt>
                  <dd>−{taka(savings)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="text-muted">Calculated at checkout</dd>
              </div>
            </dl>
            <div className="mt-6 flex justify-between border-t border-line pt-5">
              <span className="font-semibold">Estimated total</span>
              <span className="text-xl font-semibold">{taka(subtotal)}</span>
            </div>
            <Link to="/checkout" className="btn-dark mt-6 w-full">
              Secure checkout <Icon name="arrow-right" size={16} />
            </Link>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted">
              <Icon name="shield" size={14} /> Secure checkout · Cash on delivery available
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
