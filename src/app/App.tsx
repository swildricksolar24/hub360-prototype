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
import { NeedsDatabase } from './pages/app/query-builder/frame/NeedsDatabase';
import { NewQueryStart, QueryBuilderLayout } from './pages/app/query-builder/QueryBuilderLayout';
import { AppShell } from './shell/AppShell';
import { DEFAULT_SECTION } from './shell/navigation';

// Query Builder screens: one chunk each (06 includes 05, 08 includes 07)
const AddTheOrdersMenu = lazy(() => import('./pages/app/query-builder/screens/01-add-the-orders-menu'));
const ChooseADatabase = lazy(() => import('./pages/app/query-builder/screens/00-choose-a-database'));
const ConnectADatabase = lazy(() => import('./pages/app/query-builder/screens/02-connect-a-database'));
const DataSources = lazy(() => import('./pages/app/query-builder/data-sources/DataSourcesPage'));
const DataModels = lazy(() => import('./pages/app/query-builder/screens/DataModelsPage'));
const PickATable = lazy(() => import('./pages/app/query-builder/screens/03-pick-a-table'));
const SetDataRules = lazy(() => import('./pages/app/query-builder/screens/04-set-data-rules'));
const BuildTheQuery = lazy(() => import('./pages/app/query-builder/screens/05-build-the-query'));
const PublishTheReport = lazy(() => import('./pages/app/query-builder/screens/06-publish-the-report'));
const Reports = lazy(() => import('./pages/app/query-builder/screens/ReportsPage'));
const LiveOrdersTable = lazy(() => import('./pages/app/query-builder/screens/07-live-orders-table'));
const OrderDetailDrawer = lazy(() => import('./pages/app/query-builder/screens/08-order-detail-drawer'));
// New Query's own 07 / 08: the report the user published and one of its rows
const PublishedReport = lazy(() => import('./pages/app/query-builder/screens/07-published-report'));
const PublishedRecord = lazy(() =>
  import('./pages/app/query-builder/screens/07-published-report').then(m => ({ default: m.PublishedRecord })),
);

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
            <Route element={<QueryBuilderLayout key="walkthrough" run="walkthrough" />}>
              <Route path="query-builder/navigation" element={<AddTheOrdersMenu />} />
              <Route path="query-builder/data-sources" element={<DataSources />} />
              <Route path="query-builder/data-sources/new" element={<ConnectADatabase />} />
              <Route path="query-builder/data-models/tables" element={<PickATable />} />
              {/* Where the tables were before they moved under Data Models */}
              <Route path="query-builder/data-sources/solartopps" element={<Navigate to="/app/query-builder/data-models/tables" replace />} />
              {/* "Connect a database first" until Data Sources has one */}
              <Route element={<NeedsDatabase />}>
                <Route path="query-builder/data-models" element={<DataModels />} />
                <Route path="query-builder/data-models/order-list" element={<SetDataRules />} />
                <Route path="query-builder/query" element={<BuildTheQuery />} />
                <Route path="query-builder/query/publish" element={<PublishTheReport />} />
              </Route>
              {/* Published reports, and one of them (07) with an order open (08) */}
              <Route path="query-builder/reports" element={<Reports />} />
              <Route path="query-builder/reports/:reportId" element={<LiveOrdersTable />} />
              <Route path="query-builder/reports/:reportId/:orderId" element={<OrderDetailDrawer />} />
              <Route path="query-builder/orders" element={<LiveOrdersTable />} />
              <Route path="query-builder/orders/:orderId" element={<OrderDetailDrawer />} />
            </Route>
            {/* New Query (Tier 2): the same screens from an empty workspace, in build order, with the Query Builder guide */}
            <Route element={<QueryBuilderLayout key="new-query" run="new-query" />}>
              <Route path="query-builder/new" element={<NewQueryStart />} />
              <Route path="query-builder/new/start" element={<ChooseADatabase />} />
              <Route path="query-builder/new/connect" element={<ConnectADatabase />} />
              <Route path="query-builder/new/table" element={<PickATable />} />
              <Route path="query-builder/new/model" element={<SetDataRules />} />
              <Route path="query-builder/new/query" element={<BuildTheQuery />} />
              <Route path="query-builder/new/publish" element={<PublishTheReport />} />
              <Route path="query-builder/new/menu" element={<AddTheOrdersMenu />} />
              <Route path="query-builder/new/report" element={<PublishedReport />} />
              <Route path="query-builder/new/report/:rowId" element={<PublishedRecord />} />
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
