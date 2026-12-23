import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { MotionConfig } from "framer-motion";
import AnnouncementBar from "./components/announcementbar";
import DemoBanner from "./components/demobanner";
import Navbar from "./components/navbar";
import Footer from "./components/footer";
import WhatsAppButton from "./components/whatsappbutton";
import CartDrawer from "./components/cartdrawer";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "./components/protectedroute";
import AdminRoute from "./components/adminroute";
import { AuthProvider } from "./context/authcontext";
import { CartProvider } from "./context/cartcontext";
import { ToastProvider } from "./context/toastcontext";
import { WishlistProvider } from "./context/wishlistcontext";
import Home from "./pages/home";

// Pages other than Home load on demand, so the first visit downloads less.
const Shop = lazy(() => import("./pages/shop"));
const Product = lazy(() => import("./pages/product"));
const Cart = lazy(() => import("./pages/cart"));
const Checkout = lazy(() => import("./pages/checkout"));
const About = lazy(() => import("./pages/about"));
const Contact = lazy(() => import("./pages/contact"));
const Login = lazy(() => import("./pages/login"));
const Register = lazy(() => import("./pages/register"));
const Profile = lazy(() => import("./pages/profile"));
const Orders = lazy(() => import("./pages/orders"));
const OrderDetail = lazy(() => import("./pages/order-detail"));
const OrderSuccess = lazy(() => import("./pages/order-success"));
const OrderFailed = lazy(() => import("./pages/order-failed"));
const NotFound = lazy(() => import("./pages/notfound"));
const ForgotPassword = lazy(() => import("./pages/forgotpassword"));
const ResetPassword = lazy(() => import("./pages/resetpassword"));
const VerifyEmail = lazy(() => import("./pages/verifyemail"));
const AdminLayout = lazy(() => import("./pages/admin/adminlayout"));
const AdminDashboard = lazy(() => import("./pages/admin/admindashboard"));
const AdminOrders = lazy(() => import("./pages/admin/adminorders"));
const AdminProducts = lazy(() => import("./pages/admin/adminproducts"));
const Wishlist = lazy(() => import("./pages/wishlist"));

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading page">
      <Loader2 size={36} className="animate-spin text-accent" />
    </div>
  );
}

const protect = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

function App() {
  return (
    <MotionConfig reducedMotion="user">
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
          <ScrollToTop />
          <div className="min-h-screen bg-bg-primary flex flex-col">
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
            >
              Skip to content
            </a>
            <DemoBanner />
            <AnnouncementBar />
            <Navbar />
            <main id="main" className="flex-1">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/product/:slug" element={<Product />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/checkout" element={protect(<Checkout />)} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/verify-email" element={protect(<VerifyEmail />)} />
                  <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="products" element={<AdminProducts />} />
                  </Route>
                  <Route path="/profile" element={protect(<Profile />)} />
                  <Route path="/orders" element={protect(<Orders />)} />
                  <Route path="/orders/:id" element={protect(<OrderDetail />)} />
                  <Route path="/order-success" element={<OrderSuccess />} />
                  <Route path="/order-failed" element={<OrderFailed />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <CartDrawer />
            <WhatsAppButton />
          </div>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
    </MotionConfig>
  );
}

export default App;
