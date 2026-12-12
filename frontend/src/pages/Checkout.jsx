import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Alert, QuantityInput, Spinner } from "../components/ui/Primitives";
import api, { errorMessage } from "../lib/api";
import { useApi, useTitle } from "../lib/hooks";
import { cls, img, taka } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import ProviderBadge from "../components/ui/ProviderBadge";

const CITIES = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh", "Cumilla", "Gazipur", "Narayanganj", "Other"];
const PHONE_RE = /^(\+?88)?01[3-9]\d{8}$/;

// Online methods need a connected gateway, or (for mobile banking) a number to send money to.
const isUsable = (m) => m.gateway_enabled || (m.kind === "mobile" && !!m.account_number) || !m.is_online;

export default function Checkout() {
  useTitle("Checkout");
  const { items, subtotal, clear, update, remove, add } = useCart();
  const { user } = useAuth();
  const { config } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: allMethods } = useApi("/payment-methods/", { initial: [] });

  const methods = allMethods;
  const offline = methods.filter((m) => !m.is_online);
  const online = methods.filter((m) => m.is_online);

  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", city: "Dhaka", note: "" });
  const [zone, setZone] = useState("inside");
  const [payment, setPayment] = useState(null);
  const [payPhone, setPayPhone] = useState("");
  const [trxId, setTrxId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user)
      setForm((f) => ({
        ...f,
        name: f.name || user.name || "",
        phone: f.phone || user.phone || "",
        email: f.email || user.email || "",
      }));
  }, [user]);

  // Default selection: first offline method (cash on delivery), else first usable online one.
  useEffect(() => {
    if (payment || !methods.length) return;
    const first = offline[0] || online.find(isUsable);
    if (first) setPayment(first.id);
  }, [methods, offline, online, payment]);

  useEffect(() => setZone(form.city === "Dhaka" ? "inside" : "outside"), [form.city]);

  // Re-validate coupon when the bag changes.
  useEffect(() => {
    setApplied(null);
  }, [subtotal]);

  if (!items.length && !done)
    return <Navigate to="/cart" replace />;

  const selected = methods.find((m) => m.id === payment);
  const manualMobile = selected?.kind === "mobile" && !selected.gateway_enabled;
  const discount = applied ? Number(applied.discount) : 0;
  const threshold = Number(config.free_shipping_threshold || 0);
  const freeDelivery = threshold && subtotal - discount >= threshold;
  const delivery = freeDelivery ? 0 : zone === "inside" ? Number(config.delivery_inside) : Number(config.delivery_outside);
  const total = subtotal - discount + delivery;

  function removeItem(item) {
    remove(item.key);
    toast(`Removed ${item.name}`, "success", {
      action: { label: "Undo", onClick: () => add({ ...item, final_price: item.price, price: item.originalPrice }, item) },
    });
  }

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setCouponBusy(true);
    setCouponError("");
    try {
      const { data } = await api.post("/coupons/apply/", { code: coupon, subtotal });
      setApplied(data);
      toast(`Coupon ${data.code} applied`);
    } catch (err) {
      setApplied(null);
      setCouponError(errorMessage(err));
    } finally {
      setCouponBusy(false);
    }
  }

  async function placeOrder(e) {
    e.preventDefault();
    setError("");
    const fail = (msg) => {
      setError(msg);
      setAttempt((a) => a + 1);
    };
    if (!PHONE_RE.test(form.phone.replace(/[\s-]/g, ""))) return fail("Please enter a valid Bangladeshi mobile number (e.g. 01712345678).");
    if (!selected) return fail("Please choose a payment method.");
    if (manualMobile) {
      if (!PHONE_RE.test(payPhone.replace(/[\s-]/g, ""))) return fail(`Please enter the ${selected.name} number you sent money from.`);
      if (trxId.trim().length < 6) return fail(`Please enter the ${selected.name} transaction ID (TrxID).`);
    }
    setBusy(true);
    try {
      const { data } = await api.post("/orders/", {
        ...form,
        phone: form.phone.replace(/[\s-]/g, ""),
        delivery_zone: zone,
        paymentmethod: payment,
        payment_phone: manualMobile ? payPhone.replace(/[\s-]/g, "") : "",
        transaction_id: manualMobile ? trxId.trim().toUpperCase() : "",
        coupon_code: applied?.code || "",
        items: items.map((i) => ({ product: i.id, quantity: i.quantity, size: i.size, color: i.color })),
      });
      setDone(true);
      clear();
      if (data.payment_url) {
        window.location.href = data.payment_url; // connected payment gateway
        return;
      }
      navigate(`/order-success/${data.order_number}`, { state: { order: data }, replace: true });
    } catch (err) {
      fail(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="bg-cream/50">
      <div className="container-x py-10 lg:py-14">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <h1 className="heading">Checkout</h1>
          <ol className="hidden items-center gap-3 text-xs font-medium sm:flex tracking-[0.14em] text-muted uppercase">
            <li>
              <Link to="/cart" className="hover:text-ink">
                Bag
              </Link>
            </li>
            <Icon name="chevron-right" size={12} />
            <li className="text-ink">Details</li>
            <Icon name="chevron-right" size={12} />
            <li>Confirmation</li>
          </ol>
        </div>

        {!user && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border border-line bg-white px-5 py-4 text-sm">
            <span>Have an account? Sign in to track orders and check out faster.</span>
            <Link to="/login?next=/checkout" className="font-semibold underline underline-offset-4">
              Sign in
            </Link>
          </div>
        )}

        {error && (
          <Alert key={attempt} title="We couldn't place your order" className="mb-8">
            {error}
          </Alert>
        )}

        <form id="checkout-form" onSubmit={placeOrder} className="grid gap-10 pb-24 lg:grid-cols-12 lg:pb-0">
          <div className="space-y-8 lg:col-span-7">
            <Panel step="1" title="Contact & delivery">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" id="name">
                  <input id="name" required autoComplete="name" className="input" {...f("name")} />
                </Field>
                <Field label="Mobile number" id="phone">
                  <input id="phone" required type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="input" {...f("phone")} />
                </Field>
                <Field label="Email (optional)" id="email" className="sm:col-span-2">
                  <input id="email" type="email" autoComplete="email" className="input" {...f("email")} />
                </Field>
                <Field label="Full address" id="address" className="sm:col-span-2">
                  <textarea id="address" required rows={2} autoComplete="street-address" placeholder="House, road, area" className="input" {...f("address")} />
                </Field>
                <Field label="City / District" id="city">
                  <select id="city" className="input" {...f("city")}>
                    {CITIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Order note (optional)" id="note">
                  <input id="note" placeholder="e.g. call before delivery" className="input" {...f("note")} />
                </Field>
              </div>
            </Panel>

            <Panel step="2" title="Delivery method">
              <div role="radiogroup" aria-label="Delivery method" className="grid gap-3 sm:grid-cols-2">
                {[
                  ["inside", "Inside Dhaka", "1–2 working days", config.delivery_inside, "zap"],
                  ["outside", "Outside Dhaka", "3–5 working days", config.delivery_outside, "truck"],
                ].map(([v, l, d, price, icon]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={zone === v}
                    onClick={() => setZone(v)}
                    className={cls(
                      "flex items-center gap-4 rounded-md p-4 text-left transition",
                      zone === v ? "bg-white shadow-[0_0_0_2px_var(--color-ink)]" : "bg-[#f4f5f8] hover:bg-white hover:shadow-[0_0_0_1px_var(--color-line)]",
                    )}
                  >
                    <span className={cls("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", zone === v ? "bg-ink text-white" : "bg-white text-ink")}>
                      <Icon name={icon} size={20} />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{l}</span>
                      <span className="block text-xs text-muted">{d}</span>
                    </span>
                    <span className="text-sm font-semibold">{freeDelivery ? <span className="text-emerald-700">Free</span> : taka(price)}</span>
                  </button>
                ))}
              </div>
              {threshold > 0 && !freeDelivery && (
                <p className="mt-3 text-xs text-muted">
                  Add <b className="text-ink">{taka(threshold - (subtotal - discount))}</b> more for free delivery.
                </p>
              )}
            </Panel>

            <Panel step="3" title="Select payment method">
              {!methods.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-36 animate-pulse bg-cream" />
                  ))}
                </div>
              ) : (
                <>
                  <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {methods.map((m) => (
                      <PaymentTile key={m.id} method={m} checked={payment === m.id} onSelect={() => setPayment(m.id)} />
                    ))}
                  </div>

                  {selected && !selected.is_online && (
                    <p className="mt-5 flex items-start gap-3 bg-cream/70 px-4 py-3 text-sm text-ink-soft">
                      <Icon name="truck" size={18} className="mt-0.5 shrink-0" />
                      {selected.description || `Pay ${taka(total)} in cash when your order arrives. Please keep the exact amount ready.`}
                    </p>
                  )}

                  {manualMobile && (
                    <div className="mt-5 space-y-5 border border-line p-5">
                      <div className="flex items-center gap-3">
                        <ProviderBadge method={selected} size={36} />
                        <div>
                          <p className="text-sm font-semibold">Pay with {selected.name}</p>
                          <p className="text-xs text-muted">Send the money first, then enter the details below.</p>
                        </div>
                      </div>
                      <ol className="space-y-3 text-sm text-ink-soft">
                        <Step n="1">
                          Open your {selected.name} app and choose <b className="text-ink">{selected.account_type === "merchant" ? "Payment" : "Send Money"}</b>.
                        </Step>
                        <Step n="2">
                          Send <b className="text-ink">{taka(total)}</b> to{" "}
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(selected.account_number);
                              toast("Number copied");
                            }}
                            className="inline-flex items-center gap-1 bg-cream px-2 py-0.5 font-mono font-semibold text-ink transition hover:bg-line"
                            title="Copy number"
                          >
                            {selected.account_number} <Icon name="copy" size={13} />
                          </button>{" "}
                          <span className="text-xs text-muted capitalize">({selected.account_type || "personal"})</span>
                        </Step>
                        <Step n="3">Enter the number you paid from and the transaction ID.</Step>
                      </ol>
                      {selected.description && <p className="text-xs text-muted">{selected.description}</p>}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label={`Your ${selected.name} number`} id="pay-phone">
                          <input id="pay-phone" type="tel" inputMode="numeric" value={payPhone} onChange={(e) => setPayPhone(e.target.value)} placeholder="01XXXXXXXXX" className="input" />
                        </Field>
                        <Field label="Transaction ID (TrxID)" id="trx">
                          <input id="trx" value={trxId} onChange={(e) => setTrxId(e.target.value.toUpperCase())} placeholder="e.g. 9BC4XY12ZQ" className="input font-mono" />
                        </Field>
                      </div>
                    </div>
                  )}

                  {selected?.is_online && selected.gateway_enabled && (
                    <p className="mt-5 flex items-center gap-3 bg-cream/70 px-4 py-3 text-sm text-ink-soft">
                      <Icon name="shield" size={18} className="shrink-0" /> You'll be taken to {selected.name} to complete the payment securely.
                    </p>
                  )}

                  <p className="mt-5 flex items-center gap-2 text-xs text-muted">
                    <Icon name="shield" size={14} /> Your payment details are never stored on our servers.
                  </p>
                </>
              )}
            </Panel>
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-28 bg-white p-6 lg:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-[0.18em] uppercase">Your order</h2>
                <Link to="/cart" className="text-xs underline underline-offset-4">
                  Edit bag
                </Link>
              </div>
              <ul className="mt-6 max-h-96 divide-y divide-line overflow-y-auto pr-1">
                {items.map((i) => (
                  <li key={i.key} className="flex gap-4 py-4 first:pt-0">
                    <Link to={`/product/${i.slug}`} className="h-24 w-[72px] shrink-0 overflow-hidden bg-cream">
                      <img src={img(i.image)} alt="" className="h-full w-full object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm leading-snug font-medium">{i.name}</p>
                        <button type="button" onClick={() => removeItem(i)} aria-label={`Remove ${i.name}`} title="Remove" className="-mt-0.5 -mr-1 p-1 text-muted transition hover:text-sale">
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                      <p className="text-xs text-muted">{[i.size && `Size ${i.size}`, i.color].filter(Boolean).join(" · ")}</p>
                      <div className="mt-auto flex items-end justify-between pt-2">
                        <QuantityInput small value={i.quantity} max={i.stock} onChange={(q) => update(i.key, q)} />
                        <p className="text-sm font-medium">{taka(i.price * i.quantity)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-2 border-t border-line pt-6">
                {applied ? (
                  <div className="flex items-center justify-between bg-cream px-4 py-3 text-sm">
                    <span className="flex items-center gap-2">
                      <Icon name="tag" size={16} /> <b>{applied.code}</b> applied
                    </span>
                    <button type="button" onClick={() => setApplied(null)} className="text-xs underline">
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex">
                      <input
                        value={coupon}
                        onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyCoupon())}
                        placeholder="Discount code"
                        className="input"
                        aria-label="Discount code"
                      />
                      <button type="button" onClick={applyCoupon} disabled={couponBusy || !coupon} className="btn-dark px-5">
                        {couponBusy ? <Spinner /> : "Apply"}
                      </button>
                    </div>
                    {couponError && <p className="mt-2 text-xs text-sale">{couponError}</p>}
                  </>
                )}
              </div>

              <dl className="mt-6 space-y-3 text-sm">
                <Row label="Subtotal" value={taka(subtotal)} />
                {discount > 0 && <Row label="Discount" value={`−${taka(discount)}`} className="text-sale" />}
                <Row label="Delivery" value={delivery === 0 ? "Free" : taka(delivery)} />
              </dl>
              <div className="mt-5 flex items-end justify-between border-t border-line pt-5">
                <span className="font-semibold">Total</span>
                <span className="text-2xl font-semibold">{taka(total)}</span>
              </div>
              <button disabled={busy || !selected} className="btn-dark mt-6 h-14 w-full">
                {busy ? <Spinner /> : selected?.is_online && selected.gateway_enabled ? <>Pay {taka(total)}</> : <>Place order · {taka(total)}</>}
              </button>
              <p className="mt-4 text-center text-xs text-muted">
                By placing your order you agree to our{" "}
                <Link to="/help#terms" className="underline">
                  terms
                </Link>
                .
              </p>
            </div>
          </aside>
        </form>
      </div>

      {/* Mobile / tablet: total and place-order always within reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.14em] text-muted uppercase">Total</p>
            <p className="text-lg leading-tight font-semibold">{taka(total)}</p>
          </div>
          <button form="checkout-form" disabled={busy || !selected} className="btn-dark h-12 flex-1">
            {busy ? <Spinner /> : selected?.is_online && selected.gateway_enabled ? "Pay now" : "Place order"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Panel({ step, title, children }) {
  return (
    <section className="bg-white p-6 lg:p-8">
      <h2 className="mb-6 flex items-center gap-3 text-sm font-semibold tracking-[0.18em] uppercase">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, id, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
    </div>
  );
}

function tileSubtitle(m) {
  if (!isUsable(m)) return "Coming soon";
  if (!m.is_online) return "Pay when it arrives";
  if (m.gateway_enabled) return m.kind === "card" ? "Visa · Mastercard · Amex" : "Pay securely online";
  return m.account_type === "merchant" ? "Merchant payment" : "Send money";
}

function PaymentTile({ method, checked, onSelect }) {
  const disabled = !isUsable(method);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cls(
        "group relative flex min-h-36 flex-col items-center justify-center gap-1 rounded-md px-3 py-5 text-center transition duration-200",
        checked ? "bg-white shadow-[0_0_0_2px_var(--color-ink)]" : "bg-[#f4f5f8] hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,.25),0_0_0_1px_var(--color-line)]",
        disabled && "pointer-events-none",
      )}
    >
      <ProviderBadge method={method} size={48} className={cls("mb-2 transition group-hover:scale-105", disabled && "opacity-45 saturate-50")} />
      <span className={cls("text-sm leading-tight font-semibold", disabled ? "text-muted" : "text-ink")}>{method.name}</span>
      <span className={cls("text-xs leading-tight", disabled ? "text-muted/70" : "text-muted")}>{tileSubtitle(method)}</span>
      {checked && (
        <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white">
          <Icon name="check" size={12} stroke={3} />
        </span>
      )}
    </button>
  );
}

function Step({ n, children }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

function Row({ label, value, className = "" }) {
  return (
    <div className={cls("flex justify-between", className)}>
      <dt className={className ? "" : "text-muted"}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
