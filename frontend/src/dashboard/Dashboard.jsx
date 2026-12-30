import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";
import { useApi, useTitle } from "../lib/hooks";
import { cls } from "../lib/format";
import Overview from "./Overview";
import Products from "./Products";
import Categories from "./Categories";
import Orders from "./Orders";
import Customers from "./Customers";
import Banners from "./Banners";
import HomePage from "./HomePage";
import Coupons from "./Coupons";
import Reviews from "./Reviews";
import Messages from "./Messages";
import Settings from "./Settings";
import Staff from "./Staff";

const NAV = [
  { group: "Store", items: [
    ["", "Overview", "chart"],
    ["orders", "Orders", "receipt", "pending"],
    ["products", "Products", "box"],
    ["categories", "Categories", "layers"],
    ["customers", "Customers", "users"],
  ] },
  { group: "Marketing", items: [
    ["home-page", "Home page", "home"],
    ["banners", "Hero slides", "image"],
    ["coupons", "Coupons", "tag"],
    ["reviews", "Reviews", "star"],
  ] },
  { group: "Other", items: [
    ["messages", "Messages", "message", "messages"],
    ["staff", "Staff & roles", "shield"],
    ["settings", "Settings", "settings"],
  ] },
];

// Page path -> [component, permission area]; "owner" pages are for superusers only.
const PAGES = {
  "": [Overview, "overview"],
  orders: [Orders, "orders"],
  products: [Products, "products"],
  categories: [Categories, "categories"],
  customers: [Customers, "customers"],
  "home-page": [HomePage, "homepage"],
  banners: [Banners, "banners"],
  coupons: [Coupons, "coupons"],
  reviews: [Reviews, "reviews"],
  messages: [Messages, "messages"],
  staff: [Staff, "owner"],
  settings: [Settings, "settings"],
};

function canOpen(user, path) {
  const area = PAGES[path][1];
  return area === "owner" ? user.is_superuser : user.permissions.includes(`${area}.view`);
}

function NoAccess() {
  return (
    <div className="card p-16 text-center">
      <h1 className="text-base font-semibold">You don't have access to this page</h1>
      <p className="mt-1 text-sm text-slate-500">Ask the store owner to change your role.</p>
    </div>
  );
}

export default function Dashboard() {
  useTitle("Dashboard");
  const { user, setUser, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: stats } = useApi(canOpen(user, "") ? "/dashboard/stats/" : null, { params: { days: 7, _: location.pathname } });

  useEffect(() => setOpen(false), [location.pathname]);

  // Pick up role changes made by the owner without a new login.
  useEffect(() => {
    let current = true;
    api
      .get("/auth/me/")
      .then(({ data }) => current && setUser(data))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [location.pathname, setUser]);

  const nav = NAV.map((g) => ({ ...g, items: g.items.filter(([path]) => canOpen(user, path)) })).filter((g) => g.items.length);
  const home = nav[0]?.items[0][0];

  const badges = { pending: stats?.kpis.pending_orders, messages: stats?.kpis.unread_messages };

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/dashboard" className="flex items-center gap-2.5 px-5 py-5">
        <img src="/Manor.png" alt="" className="h-8 w-8 rounded-lg bg-white object-contain p-0.5" />
        <div>
          <p className="font-display text-xl leading-none font-bold tracking-[0.18em] text-white">MANOR</p>
          <p className="text-[10px] tracking-widest text-slate-400 uppercase">Admin</p>
        </div>
      </Link>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2" aria-label="Dashboard">
        {nav.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-2 text-[11px] font-medium tracking-wider text-slate-500 uppercase">{g.group}</p>
            <div className="space-y-0.5">
              {g.items.map(([to, label, icon, badge]) => (
                <NavLink
                  key={to}
                  to={`/dashboard${to ? `/${to}` : ""}`}
                  end={!to}
                  className={({ isActive }) =>
                    cls("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition", isActive ? "bg-white/10 font-medium text-white" : "text-slate-400 hover:bg-white/5 hover:text-white")
                  }
                >
                  <Icon name={icon} size={18} />
                  <span className="flex-1">{label}</span>
                  {badge && badges[badge] > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-semibold text-slate-900">{badges[badge]}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white">
          <Icon name="store" size={18} /> View store
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-xs font-semibold text-slate-900">{(user.first_name || user.username).slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.is_superuser ? "Owner" : user.role_name || "Staff"}</p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <Icon name="logout" size={17} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-slate-950 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 animate-slide-in-left bg-slate-950">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Open menu">
            <Icon name="menu" size={20} />
          </button>
          <span className="font-display text-lg font-bold tracking-[0.18em]">MANOR</span>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
          <Routes>
            {Object.entries(PAGES).map(([path, [Page]]) => {
              const element = canOpen(user, path) ? <Page /> : !path && home ? <Navigate to={`/dashboard/${home}`} replace /> : <NoAccess />;
              return path ? <Route key={path} path={path} element={element} /> : <Route key="index" index element={element} />;
            })}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
