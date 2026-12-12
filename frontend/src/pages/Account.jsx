import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Alert, EmptyState, Price, Spinner } from "../components/ui/Primitives";
import { OrderSummaryCard, OrderTimeline, StatusBadge } from "./Orders";
import api, { errorMessage } from "../lib/api";
import { useApi, useTitle } from "../lib/hooks";
import { cls, date, img, taka } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";

export function RequireAuth({ children, staff = false }) {
  const { user, ready } = useAuth();
  if (!ready)
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(window.location.pathname)}`} replace />;
  if (staff && !user.is_staff) return <Navigate to="/" replace />;
  return children;
}

export default function AccountLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = [
    ["/account", "Overview", "home", true],
    ["/account/orders", "Orders", "receipt"],
    ["/wishlist", "Wishlist", "heart"],
    ["/account/profile", "Profile", "user"],
    ["/account/password", "Password", "shield"],
  ];
  return (
    <div className="container-x py-12 lg:py-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">My account</p>
          <h1 className="heading">Hello, {user.first_name || user.username}</h1>
        </div>
        {user.is_staff && (
          <Link to="/dashboard" className="btn-outline btn-sm">
            <Icon name="grid" size={14} /> Admin dashboard
          </Link>
        )}
      </div>
      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col lg:gap-1" aria-label="Account">
          {links.map(([to, label, icon, end]) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cls("flex shrink-0 items-center gap-3 px-4 py-3 text-sm transition", isActive ? "bg-ink text-white" : "hover:bg-cream")}
            >
              <Icon name={icon} size={17} /> {label}
            </NavLink>
          ))}
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="flex shrink-0 items-center gap-3 px-4 py-3 text-left text-sm text-muted transition hover:bg-cream hover:text-ink"
          >
            <Icon name="logout" size={17} /> Sign out
          </button>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function AccountOverview() {
  useTitle("My account");
  const { user } = useAuth();
  const { data: orders, loading } = useApi("/orders/", { params: { mine: 1 }, initial: [] });
  const wishlist = useWishlist();
  const spent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total), 0);
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["Orders", orders.length, "receipt"],
          ["Total spent", taka(spent), "tag"],
          ["Wishlist", wishlist.count, "heart"],
        ].map(([l, v, i]) => (
          <div key={l} className="bg-cream p-6">
            <Icon name={i} size={20} className="text-bronze" />
            <p className="mt-4 text-2xl font-semibold">{loading && l !== "Wishlist" ? "—" : v}</p>
            <p className="text-xs tracking-[0.16em] text-muted uppercase">{l}</p>
          </div>
        ))}
      </div>
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-[0.18em] uppercase">Recent orders</h2>
          <Link to="/account/orders" className="text-xs underline underline-offset-4">
            View all
          </Link>
        </div>
        <OrderList orders={orders.slice(0, 3)} loading={loading} />
      </div>
      <div className="border border-line p-6">
        <h2 className="text-sm font-semibold tracking-[0.18em] uppercase">Account details</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Email</dt>
            <dd className="break-all">{user.email || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted">Phone</dt>
            <dd>{user.phone || "—"}</dd>
          </div>
        </dl>
        <Link to="/account/profile" className="mt-5 inline-block text-xs font-semibold tracking-[0.14em] uppercase underline underline-offset-4">
          Edit details
        </Link>
      </div>
    </div>
  );
}

function OrderList({ orders, loading }) {
  if (loading) return <Spinner />;
  if (!orders.length)
    return (
      <div className="border border-dashed border-line p-10 text-center">
        <p className="text-sm text-muted">You haven't placed any orders yet.</p>
        <Link to="/shop" className="btn-dark btn-sm mt-5">
          Start shopping
        </Link>
      </div>
    );
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.id}>
          <Link to={`/account/orders/${o.id}`} className="flex flex-wrap items-center gap-4 border border-line p-4 transition hover:border-ink sm:flex-nowrap">
            <div className="flex -space-x-3">
              {o.items.slice(0, 3).map((i) => (
                <div key={i.id} className="h-14 w-11 overflow-hidden border-2 border-white bg-cream">
                  {i.product_image && <img src={img(i.product_image)} alt="" className="h-full w-full object-cover" />}
                </div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{o.order_number}</p>
              <p className="text-xs text-muted">
                {date(o.created_at)} · {o.item_count} {o.item_count === 1 ? "item" : "items"}
              </p>
            </div>
            <StatusBadge status={o.status} />
            <p className="w-24 text-right text-sm font-semibold">{taka(o.total)}</p>
            <Icon name="chevron-right" size={16} className="text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function AccountOrders() {
  useTitle("My orders");
  const { data: orders, loading } = useApi("/orders/", { params: { mine: 1 }, initial: [] });
  return (
    <div>
      <h2 className="mb-6 text-sm font-semibold tracking-[0.18em] uppercase">Order history</h2>
      <OrderList orders={orders} loading={loading} />
    </div>
  );
}

export function AccountOrderDetail() {
  const { id } = useParams();
  const { data: order, setData, loading, error } = useApi(`/orders/${id}/`);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  useTitle(order ? `Order ${order.order_number}` : "Order");

  if (loading) return <Spinner />;
  if (error || !order) return <EmptyState icon="receipt" title="Order not found" action={<Link to="/account/orders" className="btn-dark">Back to orders</Link>} />;

  async function cancel() {
    if (!confirm("Cancel this order?")) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order.id}/cancel/`);
      setData(data);
      toast("Your order has been cancelled.");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Link to="/account/orders" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
        <Icon name="arrow-left" size={16} /> All orders
      </Link>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">{order.order_number}</h2>
          <p className="text-sm text-muted">Placed {date(order.created_at)}</p>
        </div>
        {["pending", "confirmed"].includes(order.status) && (
          <button onClick={cancel} disabled={busy} className="btn-outline btn-sm">
            {busy ? <Spinner /> : "Cancel order"}
          </button>
        )}
      </div>
      <div className="mb-10">
        <OrderTimeline status={order.status} />
      </div>
      <div className="bg-cream p-6 lg:p-8">
        <OrderSummaryCard order={order} />
      </div>
    </div>
  );
}

export function AccountProfile() {
  useTitle("Profile");
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ first_name: user.first_name, last_name: user.last_name, email: user.email, phone: user.phone || "" });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch("/auth/me/", form);
      setUser(data);
      toast("Profile updated");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }
  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <form onSubmit={submit} className="max-w-xl space-y-5">
      <h2 className="text-sm font-semibold tracking-[0.18em] uppercase">Profile details</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="p-first">First name</label>
          <input id="p-first" required className="input" {...f("first_name")} />
        </div>
        <div>
          <label className="label" htmlFor="p-last">Last name</label>
          <input id="p-last" className="input" {...f("last_name")} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="p-email">Email</label>
        <input id="p-email" type="email" required className="input" {...f("email")} />
      </div>
      <div>
        <label className="label" htmlFor="p-phone">Mobile number</label>
        <input id="p-phone" className="input" {...f("phone")} />
      </div>
      <button disabled={busy} className="btn-dark">
        {busy ? <Spinner /> : "Save changes"}
      </button>
    </form>
  );
}

export function AccountPassword() {
  useTitle("Change password");
  const toast = useToast();
  const [form, setForm] = useState({ old_password: "", new_password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (form.new_password !== form.confirm) {
      setError("The new passwords don't match.");
      setAttempt((a) => a + 1);
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/change-password/", { old_password: form.old_password, new_password: form.new_password });
      toast("Password updated");
      setForm({ old_password: "", new_password: "", confirm: "" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <form onSubmit={submit} className="max-w-md space-y-5">
      <h2 className="text-sm font-semibold tracking-[0.18em] uppercase">Change password</h2>
      {error && <Alert key={attempt}>{error}</Alert>}
      <div>
        <label className="label" htmlFor="pw-old">Current password</label>
        <input id="pw-old" type="password" autoComplete="current-password" className="input" {...f("old_password")} />
        <p className="mt-1 text-xs text-muted">Signed up with Google? Leave this empty.</p>
      </div>
      <div>
        <label className="label" htmlFor="pw-new">New password</label>
        <input id="pw-new" type="password" required autoComplete="new-password" className="input" {...f("new_password")} />
      </div>
      <div>
        <label className="label" htmlFor="pw-confirm">Confirm new password</label>
        <input id="pw-confirm" type="password" required autoComplete="new-password" className="input" {...f("confirm")} />
      </div>
      <button disabled={busy} className="btn-dark">
        {busy ? <Spinner /> : "Update password"}
      </button>
    </form>
  );
}

export function Wishlist() {
  useTitle("Wishlist");
  const { items, remove } = useWishlist();
  const { add, setOpen } = useCart();
  const toast = useToast();

  if (!items.length)
    return (
      <EmptyState
        icon="heart"
        title="Your wishlist is empty"
        text="Tap the heart on any product to save it here."
        action={
          <Link to="/shop" className="btn-dark">
            Discover products
          </Link>
        }
      />
    );

  return (
    <div className="container-x py-12 lg:py-16">
      <h1 className="heading">
        Wishlist <span className="text-2xl text-muted">({items.length})</span>
      </h1>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        {items.map((p) => (
          <div key={p.id} className="group">
            <div className="relative aspect-[3/4] overflow-hidden bg-cream">
              <Link to={`/product/${p.slug}`}>
                <img src={img(p.image)} alt={p.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              </Link>
              <button onClick={() => remove(p.id)} aria-label={`Remove ${p.name}`} className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-sm">
                <Icon name="x" size={16} />
              </button>
            </div>
            <Link to={`/product/${p.slug}`} className="mt-4 block text-[15px] font-medium hover:underline">
              {p.name}
            </Link>
            <Price price={p.price} finalPrice={p.final_price} className="mt-1" />
            {p.size_list?.length ? (
              <Link to={`/product/${p.slug}`} className="btn-outline btn-sm mt-4 w-full">
                Choose size
              </Link>
            ) : (
              <button
                disabled={p.stock === 0}
                onClick={() => {
                  add(p);
                  setOpen(true);
                  toast("Added to bag");
                }}
                className="btn-dark btn-sm mt-4 w-full"
              >
                {p.stock === 0 ? "Sold out" : "Add to bag"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
