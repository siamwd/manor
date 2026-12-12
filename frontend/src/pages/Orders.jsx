import { useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Alert, Spinner } from "../components/ui/Primitives";
import api, { errorMessage } from "../lib/api";
import { useTitle } from "../lib/hooks";
import { cls, date, img, ORDER_STATUSES, STATUS_STYLE, taka } from "../lib/format";

export function StatusBadge({ status, label }) {
  return (
    <span className={cls("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset", STATUS_STYLE[status] || STATUS_STYLE.unpaid)}>
      {label || status}
    </span>
  );
}

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];

export function OrderTimeline({ status }) {
  if (status === "cancelled")
    return (
      <div className="flex items-center gap-3 bg-red-50 px-4 py-3 text-sm text-sale">
        <Icon name="x" size={16} /> This order was cancelled.
      </div>
    );
  const current = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-2">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-col items-center text-center">
          <div className="flex w-full items-center">
            <span className={cls("h-0.5 flex-1", i === 0 ? "bg-transparent" : i <= current ? "bg-ink" : "bg-line")} />
            <span className={cls("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition", i <= current ? "border-ink bg-ink text-white" : "border-line bg-white text-muted")}>
              {i < current ? <Icon name="check" size={14} stroke={2.4} /> : <span className="text-xs font-semibold">{i + 1}</span>}
            </span>
            <span className={cls("h-0.5 flex-1", i === STEPS.length - 1 ? "bg-transparent" : i < current ? "bg-ink" : "bg-line")} />
          </div>
          <span className={cls("mt-2 text-[11px] font-medium tracking-wide", i <= current ? "text-ink" : "text-muted")}>{ORDER_STATUSES.find((x) => x.value === s)?.label}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderSummaryCard({ order }) {
  return (
    <div className="space-y-6">
      <ul className="divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex gap-4 py-4">
            <div className="h-20 w-16 shrink-0 overflow-hidden bg-cream">{i.product_image && <img src={img(i.product_image)} alt="" className="h-full w-full object-cover" />}</div>
            <div className="flex-1 text-sm">
              {i.product_slug ? (
                <Link to={`/product/${i.product_slug}`} className="font-medium hover:underline">
                  {i.product_name}
                </Link>
              ) : (
                <p className="font-medium">{i.product_name}</p>
              )}
              <p className="text-xs text-muted">{[i.size && `Size ${i.size}`, i.color, `Qty ${i.quantity}`].filter(Boolean).join(" · ")}</p>
            </div>
            <p className="text-sm font-medium">{taka(i.price * i.quantity)}</p>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd>{taka(order.subtotal)}</dd>
        </div>
        {Number(order.discount) > 0 && (
          <div className="flex justify-between text-sale">
            <dt>Discount {order.coupon_code && `(${order.coupon_code})`}</dt>
            <dd>−{taka(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd>{Number(order.delivery_charge) === 0 ? "Free" : taka(order.delivery_charge)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd>{taka(order.total)}</dd>
        </div>
      </dl>
      <div className="grid gap-6 border-t border-line pt-5 text-sm sm:grid-cols-2">
        <div>
          <p className="label">Delivery to</p>
          <p>{order.name}</p>
          <p className="text-muted">{order.phone}</p>
          <p className="text-muted">
            {order.address}, {order.city}
          </p>
        </div>
        <div>
          <p className="label">Payment</p>
          <p>{order.payment_method_name}</p>
          {order.transaction_id && (
            <p className="text-xs text-muted">
              From {order.payment_phone} · TrxID <span className="font-mono">{order.transaction_id}</span>
            </p>
          )}
          <div className="mt-1">
            <StatusBadge status={order.payment_status} />
          </div>
          {order.transaction_id && order.payment_status === "unpaid" && <p className="mt-1 text-xs text-muted">We'll confirm once we verify your payment.</p>}
        </div>
      </div>
    </div>
  );
}

export function OrderSuccess() {
  useTitle("Order confirmed");
  const { number } = useParams();
  const { state } = useLocation();
  const order = state?.order;

  return (
    <div className="container-x max-w-3xl py-16 lg:py-24">
      <div className="text-center">
        <span className="mx-auto flex h-20 w-20 animate-fade-up items-center justify-center rounded-full bg-ink text-white">
          <Icon name="check" size={36} stroke={2} />
        </span>
        <p className="eyebrow mt-8">Order confirmed</p>
        <h1 className="mt-3 font-display text-5xl font-semibold">Thank you{order?.name ? `, ${order.name.split(" ")[0]}` : ""}!</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted">
          Your order <b className="text-ink">{number}</b> has been placed. We'll call you to confirm and keep you updated until it arrives.
        </p>
      </div>
      {order && (
        <div className="mt-12 bg-cream p-6 lg:p-8">
          <OrderSummaryCard order={order} />
        </div>
      )}
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link to="/shop" className="btn-dark">
          Continue shopping
        </Link>
        <Link to={`/track-order?order_number=${number}${order?.phone ? `&phone=${order.phone}` : ""}`} className="btn-outline">
          Track order
        </Link>
      </div>
    </div>
  );
}

export function TrackOrder() {
  useTitle("Track your order");
  const [params] = useSearchParams();
  const [number, setNumber] = useState(params.get("order_number") || "");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      const { data } = await api.get("/orders/track/", { params: { order_number: number.trim(), phone: phone.trim() } });
      setOrder(data);
    } catch (err) {
      setError(errorMessage(err, "We couldn't find that order."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-x max-w-3xl py-16 lg:py-20">
      <div className="text-center">
        <p className="eyebrow mb-3">Order status</p>
        <h1 className="heading">Track your order</h1>
        <p className="mt-3 text-sm text-muted">Enter the order number from your confirmation and the phone number used at checkout.</p>
      </div>
      <form onSubmit={submit} className="mx-auto mt-10 grid max-w-xl gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <input required value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} placeholder="ORD-XXXXXXXXXX" className="input" aria-label="Order number" />
        <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className="input" aria-label="Phone number" />
        <button disabled={busy} className="btn-dark">
          {busy ? <Spinner /> : "Track"}
        </button>
      </form>
      {error && (
        <Alert title="Order not found" className="mx-auto mt-6 max-w-xl">
          {error}
        </Alert>
      )}
      {order && (
        <div className="mt-12 animate-fade-up bg-cream p-6 lg:p-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted">Order</p>
              <p className="font-semibold">{order.order_number}</p>
            </div>
            <p className="text-sm text-muted">Placed {date(order.created_at)}</p>
          </div>
          <OrderTimeline status={order.status} />
          <div className="mt-10">
            <OrderSummaryCard order={order} />
          </div>
        </div>
      )}
    </div>
  );
}
