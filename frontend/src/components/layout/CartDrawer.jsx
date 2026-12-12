import { Link, useNavigate } from "react-router-dom";
import Drawer from "./Drawer";
import Icon from "../ui/Icon";
import { EmptyState, QuantityInput } from "../ui/Primitives";
import { useCart } from "../../context/CartContext";
import { img, taka } from "../../lib/format";

export function FreeShippingBar() {
  const { freeShippingLeft, threshold, subtotal } = useCart();
  if (!threshold) return null;
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div>
      <p className="text-xs text-ink-soft">
        {freeShippingLeft > 0 ? (
          <>
            You're <span className="font-semibold text-ink">{taka(freeShippingLeft)}</span> away from free delivery
          </>
        ) : (
          <span className="flex items-center gap-1.5 font-medium text-success">
            <Icon name="check" size={14} /> You've unlocked free delivery
          </span>
        )}
      </p>
      <div className="mt-2 h-1 w-full overflow-hidden bg-sand">
        <div className="h-full bg-ink transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const { items, open, setOpen, subtotal, count, update, remove } = useCart();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  return (
    <Drawer
      open={open}
      onClose={close}
      title={`Your bag (${count})`}
      footer={
        items.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="text-lg font-semibold">{taka(subtotal)}</span>
            </div>
            <p className="text-xs text-muted">Delivery and discounts calculated at checkout.</p>
            <button
              className="btn-dark w-full"
              onClick={() => {
                close();
                navigate("/checkout");
              }}
            >
              Checkout <Icon name="arrow-right" size={16} />
            </button>
            <Link to="/cart" onClick={close} className="block text-center text-xs font-semibold tracking-[0.16em] uppercase underline underline-offset-4">
              View bag
            </Link>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <EmptyState
          title="Your bag is empty"
          text="Looks like you haven't added anything yet."
          action={
            <Link to="/shop" onClick={close} className="btn-dark">
              Start shopping
            </Link>
          }
        />
      ) : (
        <div className="px-6 py-5">
          <FreeShippingBar />
          <ul className="mt-6 divide-y divide-line">
            {items.map((item) => (
              <li key={item.key} className="flex gap-4 py-5">
                <Link to={`/product/${item.slug}`} onClick={close} className="h-28 w-22 shrink-0 overflow-hidden bg-cream">
                  <img src={img(item.image)} alt={item.name} className="h-full w-full object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex justify-between gap-3">
                    <Link to={`/product/${item.slug}`} onClick={close} className="text-sm leading-snug font-medium hover:underline">
                      {item.name}
                    </Link>
                    <button onClick={() => remove(item.key)} aria-label={`Remove ${item.name}`} className="h-fit text-muted hover:text-ink">
                      <Icon name="x" size={16} />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-muted">{[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(" · ")}</p>
                  <div className="mt-auto flex items-end justify-between pt-3">
                    <QuantityInput small value={item.quantity} max={item.stock} onChange={(q) => update(item.key, q)} />
                    <div className="text-right">
                      <p className="text-sm font-semibold">{taka(item.price * item.quantity)}</p>
                      {item.originalPrice > item.price && (
                        <p className="text-xs text-muted line-through">{taka(item.originalPrice * item.quantity)}</p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
