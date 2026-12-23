import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from './store';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomePage } from './pages/buyer/HomePage';
import { ProductDetailsPage } from './pages/buyer/ProductDetailsPage';
import { CartPage } from './pages/buyer/CartPage';
import { CheckoutPage } from './pages/buyer/CheckoutPage';
import { OrdersPage } from './pages/buyer/OrdersPage';
import { TrackingPage } from './pages/buyer/TrackingPage';
import { SellerLayout } from './pages/seller/SellerLayout';
import { SellerOverviewPage } from './pages/seller/SellerOverviewPage';
import { SellerOrdersPage } from './pages/seller/SellerOrdersPage';
import { SellerProductsPage } from './pages/seller/SellerProductsPage';
import { SellerPickupAddressesPage } from './pages/seller/SellerPickupAddressesPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminPlaygroundPage } from './pages/admin/AdminPlaygroundPage';
import { AdminEcosystemPage } from './pages/admin/AdminEcosystemPage';
import { AdminPorterPlaygroundPage } from './pages/admin/AdminPorterPlaygroundPage';
import { AdminHybridPage } from './pages/admin/AdminHybridPage';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';
import { AdminShipmentsPage } from './pages/admin/AdminShipmentsPage';
import { AdminWebhooksPage } from './pages/admin/AdminWebhooksPage';
import { UserRole } from './types';

function RequireRole({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { user } = useSelector((s: RootState) => s.auth);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useSelector((s: RootState) => s.auth);
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<ProductDetailsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/cart"
              element={
                <RequireRole role="buyer">
                  <CartPage />
                </RequireRole>
              }
            />
            <Route
              path="/checkout"
              element={
                <RequireRole role="buyer">
                  <CheckoutPage />
                </RequireRole>
              }
            />
            <Route
              path="/orders"
              element={
                <RequireRole role="buyer">
                  <OrdersPage />
                </RequireRole>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <RequireAuth>
                  <OrdersPage />
                </RequireAuth>
              }
            />
            <Route
              path="/tracking/:shipmentId"
              element={
                <RequireAuth>
                  <TrackingPage />
                </RequireAuth>
              }
            />

            <Route
              path="/seller"
              element={
                <RequireRole role="seller">
                  <SellerLayout />
                </RequireRole>
              }
            >
              <Route index element={<SellerOverviewPage />} />
              <Route path="orders" element={<SellerOrdersPage />} />
              <Route path="products" element={<SellerProductsPage />} />
              <Route path="pickup-addresses" element={<SellerPickupAddressesPage />} />
            </Route>

            <Route
              path="/admin"
              element={
                <RequireRole role="admin">
                  <AdminLayout />
                </RequireRole>
              }
            >
              <Route index element={<AdminPlaygroundPage />} />
              <Route path="ecosystem" element={<AdminEcosystemPage />} />
              <Route path="porter" element={<AdminPorterPlaygroundPage />} />
              <Route path="hybrid" element={<AdminHybridPage />} />
              <Route path="logs" element={<AdminLogsPage />} />
              <Route path="shipments" element={<AdminShipmentsPage />} />
              <Route path="webhooks" element={<AdminWebhooksPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <ToastContainer />
      </div>
    </BrowserRouter>
  );
}

export default App;

