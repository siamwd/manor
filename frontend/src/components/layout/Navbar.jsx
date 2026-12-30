import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Icon from "../ui/Icon";
import Drawer from "./Drawer";
import SearchOverlay from "./SearchOverlay";
import { useStore } from "../../context/StoreContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";
import { cls, img } from "../../lib/format";

function AnnouncementBar() {
  const { topbar } = useStore();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (topbar.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % topbar.length), 4000);
    return () => clearInterval(t);
  }, [topbar.length]);
  if (!topbar.length) return null;
  const msg = topbar[i % topbar.length];
  return (
    <div className="bg-ink text-white/90">
      <div className="container-x flex h-9 items-center justify-center text-center text-[12.5px] tracking-wide">
        {msg.link ? (
          <Link key={msg.id} to={msg.link} className="animate-fade-in hover:underline hover:underline-offset-4">
            {msg.text}
          </Link>
        ) : (
          <p key={msg.id} className="animate-fade-in">
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}

export default function Navbar() {
  const { categories } = useStore();
  const { count, setOpen } = useCart();
  const wishlist = useWishlist();
  const { user } = useAuth();
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobile(false);
    setMega(null);
  }, [location.pathname, location.search]);

  const activeMega = categories.find((c) => c.id === mega);

  return (
    <>
      <AnnouncementBar />
      <header
        className={cls(
          "sticky top-0 z-50 border-b transition-all duration-300",
          scrolled ? "border-line bg-white/90 shadow-[0_6px_20px_-14px_rgba(17,17,17,.25)] backdrop-blur-md" : "border-transparent bg-white",
        )}
        onMouseLeave={() => setMega(null)}
      >
        <div className={cls("container-x flex items-center gap-6 transition-[height] duration-300", scrolled ? "h-14 lg:h-16" : "h-16 lg:h-[82px]")}>
          <button className="-ml-2 rounded-full p-2 transition hover:bg-cream lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
            <Icon name="menu" size={22} />
          </button>

          <Link to="/" className="flex items-center gap-2.5 max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2" aria-label="MANOR home">
            <img src="/Manor.png" alt="" className="h-8 w-8 object-contain lg:h-9 lg:w-9" />
            <span className="font-display text-[28px] leading-none font-semibold tracking-[0.16em] lg:text-[34px]">MANOR</span>
          </Link>

          <nav className="ml-8 hidden h-full items-center gap-1 lg:flex" aria-label="Main">
            <NavItem to="/shop?sort=newest" onEnter={() => setMega(null)}>
              New In
            </NavItem>
            {categories.map((c) => (
              <NavItem key={c.id} to={`/category/${c.slug || c.id}`} onEnter={() => setMega(c.subcategories?.length ? c.id : null)} active={mega === c.id}>
                {c.navbar_title || c.name}
              </NavItem>
            ))}
            <NavItem to="/shop" onEnter={() => setMega(null)}>
              Shop All
            </NavItem>
            <NavItem to="/shop?on_sale=1" onEnter={() => setMega(null)} className="text-sale after:bg-sale">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-sale" aria-hidden />
              Sale
            </NavItem>
          </nav>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <IconButton label="Search" onClick={() => setSearch(true)} icon="search" />
            <Link
              to={user ? "/account" : "/login"}
              aria-label="Account"
              title={user ? `Hi, ${user.first_name || user.username}` : "Sign in"}
              className="hidden items-center gap-2 rounded-full p-2 transition hover:bg-cream sm:flex"
            >
              <Icon name="user" size={20} />
              {user && <span className="hidden max-w-[100px] truncate pr-1 text-[14px] text-ink-soft xl:inline">Hi, {user.first_name || user.username}</span>}
            </Link>
            <Link to="/wishlist" aria-label="Wishlist" className="relative hidden rounded-full p-2 transition hover:bg-cream sm:block">
              <Icon name="heart" size={20} />
              {wishlist.count > 0 && <Badge>{wishlist.count}</Badge>}
            </Link>
            <button onClick={() => setOpen(true)} aria-label={`Bag, ${count} items`} className="relative rounded-full p-2.5 transition hover:bg-cream">
              <Icon name="bag" size={24} />
              {count > 0 && <Badge>{count}</Badge>}
            </button>
          </div>
        </div>

        {activeMega && (
          <div className="absolute inset-x-0 top-full hidden animate-fade-in border-t border-line bg-white shadow-[0_24px_40px_-24px_rgba(17,17,17,.25)] lg:block">
            <div className="container-x grid grid-cols-12 gap-10 py-10">
              <div className="col-span-3">
                <p className="font-display text-2xl font-semibold">{activeMega.name}</p>
                <p className="mt-1 mb-6 text-sm text-muted">Pick what you're in the mood for.</p>
                <ul className="space-y-3">
                  {activeMega.subcategories.map((s) => (
                    <li key={s.id}>
                      <Link to={`/category/${activeMega.slug || activeMega.id}?subcategory=${s.id}`} className="link-underline text-[15px]">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                  <li className="pt-2">
                    <Link to={`/category/${activeMega.slug || activeMega.id}`} className="inline-flex items-center gap-2 text-sm font-semibold">
                      View all <Icon name="arrow-right" size={14} />
                    </Link>
                  </li>
                </ul>
              </div>
              <div className="col-span-9 grid grid-cols-4 gap-5">
                {activeMega.subcategories.slice(0, 4).map((s) => (
                  <Link key={s.id} to={`/category/${activeMega.slug || activeMega.id}?subcategory=${s.id}`} className="group">
                    <div className="aspect-[4/5] overflow-hidden rounded-md bg-cream">
                      {(s.image || activeMega.image) && (
                        <img src={img(s.image || activeMega.image)} alt={s.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                      )}
                    </div>
                    <p className="mt-3 text-sm font-medium">{s.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />

      <Drawer open={mobile} onClose={() => setMobile(false)} side="left" title="Menu" width="max-w-sm">
        <nav className="flex flex-col px-6 py-4" aria-label="Mobile">
          <p className="mb-2 font-display text-2xl font-semibold">{user ? `Hi, ${user.first_name || user.username}` : "Welcome to Manor"}</p>
          <p className="mb-4 text-sm text-muted">{user ? "Good to see you again." : "Have a look around — new pieces land every week."}</p>
          <MobileLink to="/shop?sort=newest">New In</MobileLink>
          {categories.map((c) => (
            <MobileCategory key={c.id} category={c} />
          ))}
          <MobileLink to="/shop">Shop All</MobileLink>
          <MobileLink to="/shop?on_sale=1">Sale</MobileLink>
          <div className="mt-6 space-y-4 border-t border-line pt-6 text-sm">
            <Link to={user ? "/account" : "/login"} className="flex items-center gap-3">
              <Icon name="user" size={18} /> {user ? "My account" : "Sign in or create an account"}
            </Link>
            <Link to="/wishlist" className="flex items-center gap-3">
              <Icon name="heart" size={18} /> Wishlist ({wishlist.count})
            </Link>
            <Link to="/track-order" className="flex items-center gap-3">
              <Icon name="truck" size={18} /> Track your order
            </Link>
            {user?.is_staff && (
              <Link to="/dashboard" className="flex items-center gap-3">
                <Icon name="grid" size={18} /> Admin dashboard
              </Link>
            )}
          </div>
        </nav>
      </Drawer>
    </>
  );
}

function NavItem({ to, children, onEnter, active, className = "" }) {
  return (
    <NavLink
      to={to}
      onMouseEnter={onEnter}
      className={({ isActive }) =>
        cls(
          "relative flex h-full items-center px-4 text-[16px] font-medium text-ink-soft transition-colors hover:text-ink",
          "after:absolute after:bottom-[22%] after:left-3.5 after:right-3.5 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300 hover:after:scale-x-100",
          (active || (isActive && !to.includes("?"))) && "text-ink after:scale-x-100",
          className,
        )
      }
    >
      {children}
    </NavLink>
  );
}

function IconButton({ icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="rounded-full border border-line bg-cream/70 p-2.5 text-ink transition-all duration-300 hover:-translate-y-0.5 hover:border-bronze/40 hover:bg-white hover:text-bronze-dark hover:shadow-[0_8px_20px_-14px_rgba(124,90,55,.7)]"
    >
      <Icon name={icon} size={22} />
    </button>
  );
}

function Badge({ children }) {
  return (
    <span className="absolute top-0 right-0 flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-bronze px-1 text-[11px] font-semibold text-white ring-2 ring-white">
      {children}
    </span>
  );
}

function MobileLink({ to, children }) {
  return (
    <Link to={to} className="border-b border-line py-4 text-[15px] font-medium">
      {children}
    </Link>
  );
}

function MobileCategory({ category }) {
  const [open, setOpen] = useState(false);
  const subs = category.subcategories || [];
  if (!subs.length) return <MobileLink to={`/category/${category.slug || category.id}`}>{category.navbar_title || category.name}</MobileLink>;
  return (
    <div className="border-b border-line">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-4 text-[15px] font-medium" aria-expanded={open}>
        {category.navbar_title || category.name}
        <Icon name={open ? "minus" : "plus"} size={16} />
      </button>
      {open && (
        <div className="flex flex-col gap-3 pb-4 pl-3 text-sm text-ink-soft">
          <Link to={`/category/${category.slug || category.id}`}>View all</Link>
          {subs.map((s) => (
            <Link key={s.id} to={`/category/${category.slug || category.id}?subcategory=${s.id}`}>
              {s.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
