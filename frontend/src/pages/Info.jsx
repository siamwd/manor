import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Spinner } from "../components/ui/Primitives";
import api, { errorMessage } from "../lib/api";
import { useTitle } from "../lib/hooks";
import { useToast } from "../context/ToastContext";
import { freeShippingText, useStore } from "../context/StoreContext";
import { cls } from "../lib/format";

const SIZE_ROWS = [
  ["S", "36–38", "30–32", "27.5"],
  ["M", "38–40", "32–34", "28.5"],
  ["L", "40–42", "34–36", "29.5"],
  ["XL", "42–44", "36–38", "30.5"],
  ["XXL", "44–46", "38–40", "31.5"],
];

export function SizeGuideTable({ compact = false }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink text-xs tracking-wider uppercase">
              <th className="py-2 pr-4">Size</th>
              <th className="py-2 pr-4">Chest (in)</th>
              <th className="py-2 pr-4">Waist (in)</th>
              <th className="py-2">Length (in)</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_ROWS.map((r) => (
              <tr key={r[0]} className="border-b border-line">
                {r.map((c, i) => (
                  <td key={i} className={cls("py-2.5 pr-4 tabular-nums", i === 0 && "font-semibold")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!compact && <p className="mt-3 text-xs text-muted">Between sizes? We recommend sizing up for a relaxed fit.</p>}
    </div>
  );
}

const FAQ = [
  ["How long does delivery take?", "Inside Dhaka orders arrive in 1–2 working days. Outside Dhaka takes 3–5 working days."],
  ["Do you offer cash on delivery?", "Yes — cash on delivery is available everywhere we deliver. You can also pay online."],
  ["Can I exchange a product?", "Absolutely. You can exchange any unused item with tags attached within 7 days of delivery."],
  ["How do I track my order?", "Use the Track Order page with your order number and phone number, or check My Account → Orders."],
  ["Can I cancel my order?", "Orders can be cancelled from your account while they are Pending or Confirmed."],
];

export default function Info() {
  const { config } = useStore();
  const free = freeShippingText(config, "Free delivery on orders over");
  useTitle("Help & policies");
  const { hash } = useLocation();
  const [open, setOpen] = useState(0);

  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }, [hash]);

  const sections = [
    ["shipping", "Shipping & delivery"],
    ["returns", "Returns & exchange"],
    ["size-guide", "Size guide"],
    ["faq", "FAQ"],
    ["privacy", "Privacy policy"],
    ["terms", "Terms of service"],
  ];

  return (
    <div>
      <div className="bg-cream">
        <div className="container-x py-16">
          <p className="eyebrow mb-3">Customer care</p>
          <h1 className="heading">Help & policies</h1>
        </div>
      </div>
      <div className="container-x grid gap-12 py-14 lg:grid-cols-[220px_1fr]">
        <nav className="hidden lg:block" aria-label="Sections">
          <ul className="sticky top-28 space-y-3 text-sm">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="link-underline text-ink-soft hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl space-y-16 text-[15px] leading-relaxed text-ink-soft">
          <Section id="shipping" title="Shipping & delivery">
            <p>We deliver across Bangladesh through trusted courier partners.</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Inside Dhaka: ৳{config.delivery_inside} · 1–2 working days</li>
              <li>Outside Dhaka: ৳{config.delivery_outside} · 3–5 working days</li>
              {free && <li>{free}</li>}
            </ul>
          </Section>
          <Section id="returns" title="Returns & exchange">
            <p>
              Not quite right? Exchange any unused item with original tags within 7 days of delivery. Contact us with your order number and
              we'll arrange a pickup. Sale items can be exchanged for size only.
            </p>
          </Section>
          <Section id="size-guide" title="Size guide">
            <SizeGuideTable />
          </Section>
          <Section id="faq" title="Frequently asked questions">
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(([q, a], i) => (
                <div key={q}>
                  <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between py-4 text-left font-medium text-ink" aria-expanded={open === i}>
                    {q} <Icon name={open === i ? "minus" : "plus"} size={16} />
                  </button>
                  {open === i && <p className="pb-4 text-sm">{a}</p>}
                </div>
              ))}
            </div>
          </Section>
          <Section id="privacy" title="Privacy policy">
            <p>
              We only collect the information needed to process your orders and improve your experience. We never sell your data. Payment
              details are handled by our payment partners and are never stored on our servers.
            </p>
          </Section>
          <Section id="terms" title="Terms of service">
            <p>
              By placing an order you agree to provide accurate delivery information. Prices and availability may change without notice.
              We reserve the right to cancel orders in case of pricing errors or suspected fraud.
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-28 space-y-4">
      <h2 className="font-display text-3xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function About() {
  useTitle("Our story");
  return (
    <div>
      <section className="bg-ink text-white">
        <div className="container-x py-24 text-center lg:py-32">
          <p className="text-[11px] font-semibold tracking-[0.3em] text-white/70 uppercase">Our story</p>
          <h1 className="mx-auto mt-6 max-w-3xl font-display text-5xl leading-tight font-semibold sm:text-7xl">Clothes made to be worn, not just bought.</h1>
        </div>
      </section>
      <section className="container-x grid gap-12 py-20 lg:grid-cols-2 lg:gap-20">
        <div className="space-y-5 text-[15px] leading-relaxed text-ink-soft">
          <p className="eyebrow">Since day one</p>
          <h2 className="heading">Quality you can feel, prices that make sense.</h2>
          <p>
            MANOR started with a simple idea: everyday clothing should be beautifully made, comfortable and honestly priced. We work closely
            with skilled makers to source better fabrics and refine every fit.
          </p>
          <p>From crisp shirts to relaxed weekend wear, each piece is designed to last beyond a season — and to look good doing it.</p>
        </div>
        <div className="grid grid-cols-2 gap-px bg-line">
          {[
            ["10k+", "Happy customers"],
            ["64", "Districts delivered"],
            ["7 days", "Easy exchange"],
            ["4.8★", "Average rating"],
          ].map(([n, l]) => (
            <div key={l} className="bg-cream p-8">
              <p className="font-display text-5xl font-semibold">{n}</p>
              <p className="mt-2 text-xs tracking-[0.16em] text-muted uppercase">{l}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container-x text-center">
        <Link to="/shop" className="btn-dark">
          Explore the collection <Icon name="arrow-right" size={16} />
        </Link>
      </section>
    </div>
  );
}

export function Contact() {
  const { config } = useStore();
  useTitle("Contact us");
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/contact/", form);
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="container-x grid gap-16 py-16 lg:grid-cols-2 lg:py-24">
      <div>
        <p className="eyebrow mb-3">Get in touch</p>
        <h1 className="heading">We'd love to hear from you</h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">Questions about an order, sizing or a collaboration? Send us a message and we'll reply within a day.</p>
        <div className="mt-10 space-y-6 text-sm">
          {[
            ["phone", "Call us", config.support_phone || "—"],
            ["mail", "Email", config.support_email || "—"],
            ["pin", "Studio", "House 12, Road 5, Dhanmondi, Dhaka"],
            ["clock", "Hours", "Every day, 10am – 10pm"],
          ].map(([icon, t, v]) => (
            <div key={t} className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-cream">
                <Icon name={icon} size={18} />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] uppercase">{t}</p>
                <p className="mt-1 text-muted">{v}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-cream p-6 sm:p-10">
        {sent ? (
          <div className="flex h-full flex-col items-center justify-center py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink text-white">
              <Icon name="check" size={28} />
            </span>
            <h2 className="mt-6 font-display text-3xl font-semibold">Message sent</h2>
            <p className="mt-2 text-sm text-muted">Thanks — we'll get back to you shortly.</p>
            <button onClick={() => setSent(false)} className="btn-outline mt-8">
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="c-name">Name</label>
                <input id="c-name" required className="input" {...f("name")} />
              </div>
              <div>
                <label className="label" htmlFor="c-email">Email</label>
                <input id="c-email" type="email" required className="input" {...f("email")} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="c-subject">Subject</label>
              <input id="c-subject" className="input" {...f("subject")} />
            </div>
            <div>
              <label className="label" htmlFor="c-message">Message</label>
              <textarea id="c-message" required rows={6} className="input" {...f("message")} />
            </div>
            <button disabled={busy} className="btn-dark w-full">
              {busy ? <Spinner /> : "Send message"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function NotFound() {
  useTitle("Page not found");
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-[120px] leading-none font-semibold text-sand sm:text-[180px]">404</p>
      <h1 className="-mt-4 font-display text-4xl font-semibold">This page has wandered off</h1>
      <p className="mt-3 text-sm text-muted">The page you're looking for doesn't exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-dark">
          Go home
        </Link>
        <Link to="/shop" className="btn-outline">
          Shop all
        </Link>
      </div>
    </div>
  );
}
