import { lazy } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { RequireAuth } from './auth/RequireAuth';
import { NarrowScreenModal } from './components/NarrowScreenModal';
import { DashboardPage } from './pages/app/dashboard/DashboardPage';
import { HelpPage } from './pages/app/HelpPage';
import { InventoryDashboardPage } from './pages/app/inventory/InventoryDashboardPage';
import { ItemRecordPage } from './pages/app/inventory/items/ItemRecordPage';
import { ItemsPage } from './pages/app/inventory/items/ItemsPage';
import { LocationDetailsPage } from './pages/app/inventory/LocationDetailsPage';
import { OrderRecordPage } from './pages/app/inventory/orders/OrderRecordPage';
import { OrdersPage } from './pages/app/inventory/orders/OrdersPage';
import { WarehouseRecordPage } from './pages/app/inventory/WarehouseRecordPage';
import { WarehousesPage } from './pages/app/inventory/WarehousesPage';
import { AccountSettingsPage } from './pages/app/account/AccountSettingsPage';
import { NewTabPage, SectionPage } from './pages/app/SectionPage';
import { ForgotPasswordPage, ResetPasswordPage, ResetSuccessPage, VerifyEmailPage } from './pages/auth/PasswordResetPages';
import { SignInPage } from './pages/auth/SignInPage';
import { SignUpPage } from './pages/auth/SignUpPage';
import { QueryBuilderLayout } from './pages/app/query-builder/QueryBuilderLayout';
import { AppShell } from './shell/AppShell';
import { DEFAULT_SECTION } from './shell/navigation';

// Query Builder screens: one chunk each (06 includes 05, 08 includes 07)
const AddTheOrdersMenu = lazy(() => import('./pages/app/query-builder/screens/01-add-the-orders-menu'));
const ConnectADatabase = lazy(() => import('./pages/app/query-builder/screens/02-connect-a-database'));
const PickATable = lazy(() => import('./pages/app/query-builder/screens/03-pick-a-table'));
const SetDataRules = lazy(() => import('./pages/app/query-builder/screens/04-set-data-rules'));
const BuildTheQuery = lazy(() => import('./pages/app/query-builder/screens/05-build-the-query'));
const PublishTheReport = lazy(() => import('./pages/app/query-builder/screens/06-publish-the-report'));
const LiveOrdersTable = lazy(() => import('./pages/app/query-builder/screens/07-live-orders-table'));
const OrderDetailDrawer = lazy(() => import('./pages/app/query-builder/screens/08-order-detail-drawer'));

/** Signed-in users skip the sign-in screens. */
function PublicOnly() {
  const { user } = useAuth();
  return user ? <Navigate to="/app" replace /> : <Outlet />;
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <NarrowScreenModal />
        <Routes>
          <Route element={<PublicOnly />}>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/sign-up" element={<SignUpPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/reset-password/success" element={<ResetSuccessPage />} />
          </Route>

          {/* One shell for every /app page, so open tabs survive navigation. */}
          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to={DEFAULT_SECTION} replace />} />
            <Route path="account" element={<AccountSettingsPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="help" element={<HelpPage />} />
            <Route path="inventory/dashboard" element={<InventoryDashboardPage />} />
            <Route path="inventory/warehouses" element={<WarehousesPage />} />
            <Route path="inventory/warehouses/:code" element={<WarehouseRecordPage />} />
            <Route path="inventory/warehouses/:code/locations/:locationId" element={<LocationDetailsPage />} />
            <Route path="inventory/items" element={<ItemsPage />} />
            <Route path="inventory/items/:itemId" element={<ItemRecordPage />} />
            <Route path="inventory/orders" element={<OrdersPage />} />
            <Route path="inventory/orders/:orderId" element={<OrderRecordPage />} />
            <Route path="new-tab/:id" element={<NewTabPage />} />
            {/* Query Builder flow (Figma DB 11:768): screens 01–08, sharing their prototype data and Helper group */}
            <Route element={<QueryBuilderLayout />}>
              <Route path="query-builder/navigation" element={<AddTheOrdersMenu />} />
              <Route path="query-builder/data-sources" element={<Navigate to="new" replace />} />
              <Route path="query-builder/data-sources/new" element={<ConnectADatabase />} />
              <Route path="query-builder/data-sources/solartopps" element={<PickATable />} />
              <Route path="query-builder/data-models" element={<Navigate to="order-list" replace />} />
              <Route path="query-builder/data-models/order-list" element={<SetDataRules />} />
              <Route path="query-builder/query" element={<BuildTheQuery />} />
              <Route path="query-builder/query/publish" element={<PublishTheReport />} />
              <Route path="query-builder/orders" element={<LiveOrdersTable />} />
              <Route path="query-builder/orders/:orderId" element={<OrderDetailDrawer />} />
            </Route>
            {/* New sections: add `<Route path="<section>/<page>" element={…} />` above this generic route. */}
            <Route path=":section/:page?" element={<SectionPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
