import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { StoreProvider } from "./context/StoreContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import CartDrawer from "./components/layout/CartDrawer";
import { Spinner } from "./components/ui/Primitives";
import Home from "./pages/Home";
import Shop, { SubcategoryRedirect } from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import { OrderSuccess, TrackOrder } from "./pages/Orders";
import { AuthCallback, Login, Register } from "./pages/Auth";
import AccountLayout, {
  AccountOrderDetail,
  AccountOrders,
  AccountOverview,
  AccountPassword,
  AccountProfile,
  RequireAuth,
  Wishlist,
} from "./pages/Account";
import Info, { About, Contact, NotFound } from "./pages/Info";

const Dashboard = lazy(() => import("./dashboard/Dashboard"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

function LegacyProductRedirect() {
  const { id } = useParams();
  return <Navigate to={`/product/${id}`} replace />;
}

const Loader = (
  <div className="flex min-h-screen items-center justify-center">
    <Spinner className="h-6 w-6" />
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <WishlistProvider>
              <CartProvider>
                <ScrollToTop />
                <Suspense fallback={Loader}>
                  <Routes>
                    <Route
                      path="/dashboard/*"
                      element={
                        <RequireAuth staff>
                          <Dashboard />
                        </RequireAuth>
                      }
                    />
                    <Route element={<SiteLayout />}>
                      <Route path="/" element={<Home />} />
                      <Route path="/shop" element={<Shop />} />
                      <Route path="/category/:slug" element={<Shop />} />
                      <Route path="/subcategory/:id" element={<SubcategoryRedirect />} />
                      <Route path="/product/:slug" element={<ProductDetail />} />
                      <Route path="/products/:id" element={<LegacyProductRedirect />} />
                      <Route path="/cart" element={<Cart />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route path="/order-success/:number" element={<OrderSuccess />} />
                      <Route path="/track-order" element={<TrackOrder />} />
                      <Route path="/wishlist" element={<Wishlist />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />
                      <Route path="/auth/callback" element={<AuthCallback />} />
                      <Route
                        path="/account"
                        element={
                          <RequireAuth>
                            <AccountLayout />
                          </RequireAuth>
                        }
                      >
                        <Route index element={<AccountOverview />} />
                        <Route path="orders" element={<AccountOrders />} />
                        <Route path="orders/:id" element={<AccountOrderDetail />} />
                        <Route path="profile" element={<AccountProfile />} />
                        <Route path="password" element={<AccountPassword />} />
                      </Route>
                      <Route path="/help" element={<Info />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="*" element={<NotFound />} />
                    </Route>
                  </Routes>
                </Suspense>
              </CartProvider>
            </WishlistProvider>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
