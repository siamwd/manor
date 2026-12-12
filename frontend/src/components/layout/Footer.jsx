import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../ui/Icon";
import api, { errorMessage } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import { useStore } from "../../context/StoreContext";

export function Newsletter({ dark = false }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/subscribers/", { email });
      toast(data.detail || "Thanks for subscribing — welcome to MANOR.");
      setEmail("");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md">
      <label htmlFor={dark ? "nl-dark" : "nl"} className="sr-only">
        Email address
      </label>
      <input
        id={dark ? "nl-dark" : "nl"}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        className={
          dark
            ? "flex-1 border border-white/25 bg-transparent px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/50 focus:border-white"
            : "input flex-1"
        }
      />
      <button disabled={busy} className={dark ? "btn-light" : "btn-dark"}>
        {busy ? "…" : "Join"}
      </button>
    </form>
  );
}

export default function Footer() {
  const { categories } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Link to="/" className="flex items-center gap-3">
            <img src="/Manor.png" alt="" className="h-10 w-10 rounded-full bg-white object-contain p-1" />
            <span className="font-display text-3xl font-bold tracking-[0.22em]">MANOR</span>
          </Link>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/65">
            Considered clothing for everyday life. Quality fabrics, honest prices and a fit you'll come back to — designed and
            delivered across Bangladesh.
          </p>
          <div className="mt-8">
            <p className="mb-3 text-xs font-semibold tracking-[0.2em] uppercase">Get 10% off your first order</p>
            <Newsletter dark />
          </div>
        </div>

        <FooterCol title="Shop" className="lg:col-span-2 lg:col-start-6">
          <Link to="/shop?sort=newest">New arrivals</Link>
          {categories.slice(0, 4).map((c) => (
            <Link key={c.id} to={`/category/${c.slug || c.id}`}>
              {c.name}
            </Link>
          ))}
          <Link to="/shop?on_sale=1">Sale</Link>
        </FooterCol>
        <FooterCol title="Help" className="lg:col-span-2">
          <Link to="/track-order">Track your order</Link>
          <Link to="/help#shipping">Shipping & delivery</Link>
          <Link to="/help#returns">Returns & exchange</Link>
          <Link to="/help#size-guide">Size guide</Link>
          <Link to="/help#faq">FAQ</Link>
        </FooterCol>
        <FooterCol title="Company" className="lg:col-span-2">
          <Link to="/about">Our story</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/help#privacy">Privacy policy</Link>
          <Link to="/help#terms">Terms of service</Link>
        </FooterCol>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-xs text-white/55 sm:flex-row">
          <p>© {year} MANOR. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {["instagram", "facebook", "youtube"].map((s) => (
              <a key={s} href="#" aria-label={s} className="transition hover:text-white">
                <Icon name={s} size={18} />
              </a>
            ))}
          </div>
          <p className="tracking-wider">Cash on delivery · bKash · Nagad · Cards</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children, className = "" }) {
  return (
    <div className={className}>
      <p className="mb-5 text-xs font-semibold tracking-[0.2em] uppercase">{title}</p>
      <div className="flex flex-col gap-3 text-sm text-white/65 [&>a:hover]:text-white">{children}</div>
    </div>
  );
}
