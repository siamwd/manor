import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { SectionHeader } from "../components/ui/Primitives";
import ProductCard, { ProductGrid } from "../components/product/ProductCard";
import { Newsletter } from "../components/layout/Footer";
import { useApi, useTitle } from "../lib/hooks";
import { freeShippingText, useStore } from "../context/StoreContext";
import { cls, img } from "../lib/format";

export default function Home() {
  useTitle(null);
  return (
    <>
      <Hero />
      <HomeSections />
    </>
  );
}

/* ---------------- SECTIONS (order and content come from the dashboard) ---------------- */

const SECTION_COMPONENTS = {
  marquee: Marquee,
  categories: CategoryShowcase,
  new_arrivals: ProductRail,
  promos: EditorialSplit,
  flash_sale: FlashSale,
  best_sellers: ProductRail,
  video: HomeVideo,
  features: Features,
  newsletter: NewsletterBlock,
  custom: ProductRail,
};

// Shown if the section list cannot be loaded; product sections need the API anyway.
const FALLBACK_SECTIONS = ["marquee", "categories", "promos", "video", "features", "newsletter"].map((kind) => ({ id: kind, kind }));

function HomeSections() {
  const { data, loading, error } = useApi("/home-sections/", { params: { public: 1 }, initial: [] });
  if (loading) {
    return (
      <div className="container-x pt-20 lg:pt-28">
        <ProductGrid loading count={4} />
      </div>
    );
  }
  return (error ? FALLBACK_SECTIONS : data).map((section, index) => {
    const Section = SECTION_COMPONENTS[section.kind];
    return Section ? <Section key={section.id} section={section} first={index === 0} /> : null;
  });
}

/** Where "View all" goes, or null when no shop page matches the section. */
function viewAllLink({ kind, source, category_slug: slug, category }) {
  if (source === "category" && category) return `/category/${slug || category}`;
  if (source === "newest") return "/shop?sort=newest";
  if (source === "popular") return "/shop?sort=popular";
  if (source === "on_sale") return "/shop?on_sale=1";
  if (kind === "new_arrivals") return "/shop?sort=newest";
  if (kind === "best_sellers") return "/shop?sort=popular";
  return null;
}

/* ---------------- HERO ---------------- */

const FALLBACK_SLIDES = [
  { id: "f1", title: "The New Season Edit", subtitle: "Effortless layers and refined essentials, made to be lived in.", link: "/shop?sort=newest", button_text: "Shop new in" },
];

function Hero() {
  const { data, loading } = useApi("/carousels/", { initial: [] });
  const slides = data?.length ? data : loading ? [] : FALLBACK_SLIDES;
  const [i, setI] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    if (slides.length < 2) return;
    timer.current = setInterval(() => setI((x) => (x + 1) % slides.length), 6000);
    return () => clearInterval(timer.current);
  }, [slides.length]);

  const go = (n) => {
    clearInterval(timer.current);
    setI((n + slides.length) % slides.length);
  };

  if (loading) return <div className="skeleton h-[78svh] max-h-[860px] min-h-[480px] md:h-[82svh] w-full" />;

  return (
    <section className="relative h-[78svh] max-h-[860px] min-h-[480px] md:h-[82svh] w-full overflow-hidden bg-ink" aria-roledescription="carousel">
      {slides.map((s, idx) => (
        <div
          key={s.id}
          className={cls("absolute inset-0 transition-opacity duration-1000", idx === i ? "opacity-100" : "pointer-events-none opacity-0")}
          aria-hidden={idx !== i}
        >
          {s.image ? (
            <img src={img(s.image)} alt={s.title || ""} className={cls("h-full w-full object-cover transition-transform duration-[7000ms] ease-out", idx === i ? "scale-105" : "scale-100")} />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#2b2520] via-[#4a3d31] to-[#9a7148]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
          <div className="absolute inset-0 flex items-center">
            <div className="container-x">
              {idx === i && (
                <div className="max-w-xl animate-fade-up text-white">
                  <p className="mb-5 text-[11px] font-semibold tracking-[0.32em] uppercase text-white/80">MANOR · Collection {new Date().getFullYear()}</p>
                  <h1 className="font-display text-5xl leading-[0.95] font-semibold sm:text-7xl">{s.title || "The New Season Edit"}</h1>
                  {(s.subtitle || !s.title) && <p className="mt-6 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">{s.subtitle || "Effortless layers and refined essentials, made to be lived in."}</p>}
                  <div className="mt-10 flex flex-wrap gap-3">
                    <Link to={s.link || "/shop"} className="btn-light">
                      {s.button_text || "Shop now"} <Icon name="arrow-right" size={16} />
                    </Link>
                    <Link to="/shop?on_sale=1" className="btn border border-white/60 text-white hover:bg-white hover:text-ink">
                      View sale
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}

      {slides.length > 1 && (
        <>
          <div className="absolute bottom-8 left-0 right-0">
            <div className="container-x flex items-center gap-3">
              {slides.map((s, idx) => (
                <button key={s.id} onClick={() => go(idx)} aria-label={`Go to slide ${idx + 1}`} className="group py-3">
                  <span className={cls("block h-0.5 transition-all duration-500", idx === i ? "w-14 bg-white" : "w-7 bg-white/40 group-hover:bg-white/70")} />
                </button>
              ))}
              <span className="ml-3 text-xs font-medium tracking-widest text-white/70 tabular-nums">
                {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
              </span>
            </div>
          </div>
          <div className="absolute right-6 bottom-6 hidden gap-2 sm:flex lg:right-10">
            <button onClick={() => go(i - 1)} aria-label="Previous slide" className="flex h-12 w-12 items-center justify-center border border-white/40 text-white transition hover:bg-white hover:text-ink">
              <Icon name="arrow-left" size={18} />
            </button>
            <button onClick={() => go(i + 1)} aria-label="Next slide" className="flex h-12 w-12 items-center justify-center border border-white/40 text-white transition hover:bg-white hover:text-ink">
              <Icon name="arrow-right" size={18} />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function Marquee({ first }) {
  const { marquee } = useStore();
  if (!marquee.length) return null;
  // Repeat enough times to fill wide screens, then double for a seamless loop.
  const base = Array.from({ length: Math.max(1, Math.ceil(8 / marquee.length)) }, () => marquee).flat();
  const row = [...base, ...base];
  return (
    <div className={cls("overflow-hidden border-b border-line bg-cream py-4", !first && "mt-20 border-t lg:mt-28")}>
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap hover:[animation-play-state:paused]">
        {row.map((w, i) => {
          const content = (
            <>
              {w.text} <Icon name="sparkle" size={14} className="text-bronze" />
            </>
          );
          return w.link ? (
            <Link key={i} to={w.link} className="flex items-center gap-12 font-display text-xl italic text-ink-soft hover:text-ink">
              {content}
            </Link>
          ) : (
            <span key={i} className="flex items-center gap-12 font-display text-xl italic text-ink-soft">
              {content}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- CATEGORIES ---------------- */

function CategoryShowcase({ section }) {
  const { categories, loaded } = useStore();
  if (loaded && !categories.length) return null;
  return (
    <section className="container-x pt-20 lg:pt-28">
      <SectionHeader
        eyebrow={section.eyebrow}
        title={section.title || "Find your fit"}
        action={
          <Link to="/shop" className="hidden items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase sm:flex">
            Shop all <Icon name="arrow-right" size={14} />
          </Link>
        }
      />
      <div className={cls("grid gap-4 lg:gap-6", categories.length >= 3 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2")}>
        {!loaded
          ? [1, 2, 3].map((k) => <div key={k} className="skeleton aspect-[4/5]" />)
          : categories.map((c, idx) => (
              <Link
                key={c.id}
                to={`/category/${c.slug || c.id}`}
                className={cls("group relative block overflow-hidden bg-cream", idx === 0 && categories.length === 3 ? "col-span-2 aspect-[16/10] lg:col-span-1 lg:aspect-[4/5]" : "aspect-[4/5]")}
              >
                {c.image && <img src={img(c.image)} alt={c.name} className="h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white lg:p-8">
                  <div>
                    <h3 className="font-display text-3xl font-semibold lg:text-4xl">{c.name}</h3>
                    <p className="mt-1 text-xs tracking-[0.16em] text-white/80 uppercase">{c.product_count} styles</p>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink transition group-hover:rotate-45">
                    <Icon name="arrow-up-right" size={18} />
                  </span>
                </div>
              </Link>
            ))}
      </div>
    </section>
  );
}

/* ---------------- RAILS ---------------- */

const DEFAULT_TITLES = { new_arrivals: "New arrivals", best_sellers: "Best sellers" };

function ProductRail({ section }) {
  const { data: products, loading } = useApi(`/home-sections/${section.id}/products/`, { initial: [] });
  if (!loading && !products.length) return null;
  const title = section.title || DEFAULT_TITLES[section.kind];
  const to = viewAllLink(section);
  return (
    <section className="container-x pt-20 lg:pt-28">
      <SectionHeader
        eyebrow={section.eyebrow}
        title={title}
        action={
          to && (
            <Link to={to} className="hidden items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase sm:flex">
              View all <Icon name="arrow-right" size={14} />
            </Link>
          )
        }
      />
      <ProductGrid products={products} loading={loading} count={4} />
      {to && (
        <div className="mt-10 flex justify-center lg:mt-14">
          <Link to={to} className="btn-outline group w-full sm:w-auto sm:min-w-64">
            View all {title.toLowerCase()} <Icon name="arrow-right" size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      )}
    </section>
  );
}

function getYouTubeVideoId(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    let id = "";
    if (host === "youtu.be" || host === "www.youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else id = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})(?:\/|$)/)?.[1] || "";
    }
    return /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function HomeVideo({ section }) {
  const { config } = useStore();
  const videoId = getYouTubeVideoId(config.youtube_video_url || "");
  const [playing, setPlaying] = useState(false);

  useEffect(() => setPlaying(false), [videoId]);
  if (!videoId) return null;

  return (
    <section className="container-x pt-20 lg:pt-28">
      <SectionHeader eyebrow={section.eyebrow} title={section.title || "Watch our story"} />
      <div className="relative mx-auto aspect-video max-w-[1100px] overflow-hidden rounded-lg bg-ink">
        {playing ? (
          <iframe
            title="MANOR video"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label="Play MANOR video"
            className="group absolute inset-0 grid h-full w-full place-items-center bg-black/20 transition hover:bg-black/35 focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-[-6px] focus-visible:outline-white"
            style={{ backgroundImage: `linear-gradient(#0003, #0003), url("https://i.ytimg.com/vi/${videoId}/hqdefault.jpg")`, backgroundPosition: "center", backgroundSize: "cover" }}
          >
            <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-white bg-black/45 text-white transition group-hover:scale-110 sm:h-20 sm:w-20">
              <Icon name="youtube" size={30} />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------------- FLASH SALE ---------------- */

function useCountdown() {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const [left, setLeft] = useState(end - new Date());
  useEffect(() => {
    const t = setInterval(() => {
      const e = new Date();
      e.setHours(23, 59, 59, 999);
      setLeft(e - new Date());
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor(left / 1000));
  return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function FlashSale({ section }) {
  const { data: products, loading } = useApi(`/home-sections/${section.id}/products/`, { initial: [] });
  const { h, m, s } = useCountdown();
  if (!loading && !products.length) return null;

  return (
    <section className="mt-20 bg-cream py-20 lg:mt-28 lg:py-24">
      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-3 flex items-center gap-2">
            <Icon name="zap" size={14} /> {section.eyebrow || "Flash sale"}
          </p>
          <h2 className="heading">{section.title || "Today's best deals"}</h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">Limited-time prices on selected styles. When the clock runs out, they're gone.</p>
          <div className="mt-8 flex gap-3" aria-label="Time left">
            {[
              [h, "Hours"],
              [m, "Mins"],
              [s, "Secs"],
            ].map(([v, l]) => (
              <div key={l} className="flex w-20 flex-col items-center bg-white py-4">
                <span className="font-display text-4xl font-semibold tabular-nums">{String(v).padStart(2, "0")}</span>
                <span className="mt-1 text-[10px] tracking-[0.2em] text-muted uppercase">{l}</span>
              </div>
            ))}
          </div>
          <Link to="/shop?on_sale=1" className="btn-dark mt-10">
            Shop the sale <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:col-span-8 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- EDITORIAL ---------------- */

function EditorialSplit() {
  const { data: promos, loading } = useApi("/promos/", { initial: [] });
  const { categories } = useStore();
  if (loading) return null;

  // Fall back to the first two categories until promos are added in the dashboard.
  const items = promos.length
    ? promos.map((p) => ({ key: `p${p.id}`, to: p.link || "/shop", image: p.image, eyebrow: p.eyebrow, title: p.title, subtitle: p.subtitle, cta: p.button_text || "Discover" }))
    : categories.slice(0, 2).map((c, idx) => ({
        key: `c${c.id}`,
        to: `/category/${c.slug || c.id}`,
        image: c.image,
        eyebrow: idx === 0 ? "The essentials" : "Weekend ready",
        title: idx === 0 ? `${c.name} edit` : `Shop ${c.name}`,
        cta: "Discover",
      }));
  if (!items.length) return null;

  return (
    <section className="container-x pt-20 lg:pt-28">
      <div className={cls("grid gap-4 lg:gap-6", items.length === 1 ? "" : items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
        {items.map((it) => (
          <Link key={it.key} to={it.to} className={cls("group relative block overflow-hidden bg-ink", items.length === 1 ? "aspect-[21/9]" : "aspect-[4/3]")}>
            {it.image && <img src={img(it.image)} alt="" className="h-full w-full object-cover opacity-80 transition duration-[1200ms] group-hover:scale-105 group-hover:opacity-70" />}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
              {it.eyebrow && <p className="text-[11px] font-semibold tracking-[0.3em] uppercase">{it.eyebrow}</p>}
              <h3 className="mt-4 font-display text-5xl font-semibold sm:text-6xl">{it.title}</h3>
              {it.subtitle && <p className="mt-3 max-w-md text-sm text-white/85">{it.subtitle}</p>}
              <span className="mt-8 border-b border-white pb-1 text-xs font-semibold tracking-[0.2em] uppercase">{it.cta}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------- FEATURES & NEWSLETTER ---------------- */

const FEATURES = [
  { icon: "truck", title: "Fast delivery", text: "1-3 days inside Dhaka, 5–7 days nationwide." },
  { icon: "refresh", title: "7-day exchange", text: "Wrong size? Exchange it, no questions asked." },
  { icon: "shield", title: "Secure checkout", text: "Cash on delivery or trusted online payment." },
  { icon: "headset", title: "Real support", text: "Talk to a person — 10am to 10pm, every day." },
];

function Features() {
  const { config } = useStore();
  const free = freeShippingText(config);
  const features = FEATURES.map((f) => (f.icon === "truck" && free ? { ...f, text: `${f.text} ${free}.` } : f));
  return (
    <section className="container-x pt-20 lg:pt-28">
      <div className="grid grid-cols-2 gap-px overflow-hidden border border-line bg-line lg:grid-cols-4">
        {features.map((f) => (
          <div key={f.title} className="bg-white p-6 lg:p-10">
            <Icon name={f.icon} size={28} stroke={1.3} className="text-bronze" />
            <h3 className="mt-5 text-sm font-semibold tracking-wide uppercase">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function NewsletterBlock() {
  return (
    <section className="container-x pt-20 lg:pt-28">
      <div className="flex flex-col items-center bg-sand px-6 py-16 text-center lg:py-20">
        <p className="eyebrow mb-3">The MANOR letter</p>
        <h2 className="heading max-w-2xl">Early access, private sales & 10% off your first order</h2>
        <p className="mt-4 max-w-md text-sm text-muted">No spam — just new drops and the occasional good deal.</p>
        <div className="mt-8 flex w-full justify-center">
          <Newsletter />
        </div>
      </div>
    </section>
  );
}
