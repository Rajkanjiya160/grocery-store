import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import CustomerLayout from "@/layouts/CustomerLayout";
import AdminLayout from "@/layouts/AdminLayout";
import DeliveryLayout from "@/layouts/DeliveryLayout";
import RequireAuth from "@/components/RequireAuth";
import ScrollToTop from "@/components/ScrollToTop";
import LoadingScreen from "@/components/LoadingScreen";

import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import Home from "@/pages/customer/Home";
import ShopProducts from "@/pages/customer/Products";
import ProductDetail from "@/pages/customer/ProductDetail";
import Cart from "@/pages/customer/Cart";

// pages that load on demand
const Wishlist = lazy(() => import("@/pages/customer/Wishlist"));
const Addresses = lazy(() => import("@/pages/customer/Addresses"));
const Checkout = lazy(() => import("@/pages/customer/Checkout"));
const Orders = lazy(() => import("@/pages/customer/Orders"));
const OrderDetail = lazy(() => import("@/pages/customer/OrderDetail"));
const EditOrder = lazy(() => import("@/pages/customer/EditOrder"));
const Account = lazy(() => import("@/pages/customer/Account"));
const NotificationsPage = lazy(() => import("@/pages/Notifications"));
const InvoicePage = lazy(() => import("@/pages/InvoicePage"));
const InvoiceList = lazy(() => import("@/pages/InvoiceList"));

const Dashboard = lazy(() => import("@/pages/admin/Dashboard"));
const Categories = lazy(() => import("@/pages/admin/Categories"));
const Products = lazy(() => import("@/pages/admin/Products"));
const ProductFormPage = lazy(() => import("@/pages/admin/ProductForm"));
const Inventory = lazy(() => import("@/pages/admin/Inventory"));
const Suppliers = lazy(() => import("@/pages/admin/Suppliers"));
const Purchases = lazy(() => import("@/pages/admin/Purchases"));
const PurchaseForm = lazy(() => import("@/pages/admin/PurchaseForm"));
const Settings = lazy(() => import("@/pages/admin/Settings"));
const AdminOrders = lazy(() => import("@/pages/admin/Orders"));
const AdminOrderDetail = lazy(() => import("@/pages/admin/AdminOrderDetail"));
const ModifyOrder = lazy(() => import("@/pages/admin/ModifyOrder"));
const Deliveries = lazy(() => import("@/pages/admin/Deliveries"));
const Staff = lazy(() => import("@/pages/admin/Staff"));
const CustomerAnalytics = lazy(() => import("@/pages/admin/CustomerAnalytics"));
const CustomerDetail = lazy(() => import("@/pages/admin/CustomerDetail"));
const ProductAnalytics = lazy(() => import("@/pages/admin/ProductAnalytics"));
const Reports = lazy(() => import("@/pages/admin/Reports"));
const DeliveryHome = lazy(() => import("@/pages/delivery/DeliveryHome"));
const DeliveryOrder = lazy(() => import("@/pages/delivery/DeliveryOrder"));

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          {/* ===== CUSTOMER ===== */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<ShopProducts />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/categories/:id" element={<ShopProducts />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<RequireAuth />}>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/orders/:id/edit" element={<EditOrder />} />
              <Route path="/account" element={<Account />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/addresses" element={<Addresses />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/invoices" element={<InvoiceList />} />
              <Route path="/invoices/:id" element={<InvoicePage />} />
            </Route>
          </Route>

          {/* ===== ADMIN ===== */}
          <Route
            element={
              <RequireAuth roles={["OWNER", "ADMIN", "INVENTORY_MANAGER"]} />
            }
          >
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route
                path="/admin/notifications"
                element={<NotificationsPage />}
              />

              <Route path="/admin/categories" element={<Categories />} />
              <Route path="/admin/products" element={<Products />} />
              <Route path="/admin/products/new" element={<ProductFormPage />} />
              <Route path="/admin/products/:id" element={<ProductFormPage />} />
              <Route path="/admin/inventory" element={<Inventory />} />
              <Route path="/admin/suppliers" element={<Suppliers />} />
              <Route path="/admin/purchases" element={<Purchases />} />
              <Route path="/admin/purchases/new" element={<PurchaseForm />} />
              <Route path="/admin/purchases/:id" element={<PurchaseForm />} />

              <Route element={<RequireAuth roles={["OWNER", "ADMIN"]} />}>
                <Route path="/admin/settings" element={<Settings />} />
                <Route path="/admin/orders" element={<AdminOrders />} />
                <Route
                  path="/admin/orders/:id"
                  element={<AdminOrderDetail />}
                />
                <Route
                  path="/admin/orders/:id/modify"
                  element={<ModifyOrder />}
                />
                <Route path="/admin/deliveries" element={<Deliveries />} />
                <Route path="/admin/invoices" element={<InvoiceList admin />} />
                <Route
                  path="/admin/invoices/:id"
                  element={<InvoicePage admin />}
                />
                <Route
                  path="/admin/customer-analytics"
                  element={<CustomerAnalytics />}
                />
                <Route
                  path="/admin/customers/:id"
                  element={<CustomerDetail />}
                />
                <Route
                  path="/admin/product-analytics"
                  element={<ProductAnalytics />}
                />
                <Route path="/admin/reports" element={<Reports />} />
                <Route path="/admin/staff" element={<Staff />} />
              </Route>
            </Route>
          </Route>

          {/* ===== DELIVERY (owner, admin, delivery person) ===== */}
          <Route
            element={
              <RequireAuth roles={["DELIVERY_PERSON", "OWNER", "ADMIN"]} />
            }
          >
            <Route element={<DeliveryLayout />}>
              <Route path="/delivery" element={<DeliveryHome />} />
              <Route path="/delivery/orders/:id" element={<DeliveryOrder />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
