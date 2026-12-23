import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { CheckCircle2, X } from 'lucide-react';
import { apiClient } from './api/client';
import { useAppStore } from './store/useAppStore';
import { destinations, getWorkspace, type Destination } from './workspace';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { CartModal } from './components/CartModal';
import { LoginPage } from './pages/LoginPage';
import { AccountPage } from './pages/AccountPage';

const MarketplacePage = lazy(() => import('./pages/MarketplacePage').then(({ MarketplacePage }) => ({ default: MarketplacePage })));
const FarmerDashboardPage = lazy(() => import('./pages/FarmerDashboardPage').then(({ FarmerDashboardPage }) => ({ default: FarmerDashboardPage })));
const FarmerOnboardingPage = lazy(() => import('./pages/FarmerOnboardingPage').then(({ FarmerOnboardingPage }) => ({ default: FarmerOnboardingPage })));
const AddProductPage = lazy(() => import('./pages/AddProductPage').then(({ AddProductPage }) => ({ default: AddProductPage })));
const PriceComparisonPage = lazy(() => import('./pages/PriceComparisonPage').then(({ PriceComparisonPage }) => ({ default: PriceComparisonPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then(({ OrdersPage }) => ({ default: OrdersPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(({ AdminPage }) => ({ default: AdminPage })));
const B2BWholesalePage = lazy(() => import('./pages/B2BWholesalePage').then(({ B2BWholesalePage }) => ({ default: B2BWholesalePage })));
const ExpiryDealsPage = lazy(() => import('./pages/ExpiryDealsPage').then(({ ExpiryDealsPage }) => ({ default: ExpiryDealsPage })));
const DeliveryFleetPage = lazy(() => import('./pages/DeliveryFleetPage').then(({ DeliveryFleetPage }) => ({ default: DeliveryFleetPage })));
const InventoryManagementPage = lazy(() => import('./pages/InventoryManagementPage').then(({ InventoryManagementPage }) => ({ default: InventoryManagementPage })));

function LoadingPage() {
  const label = useAppStore((state) => state.t.common.loading);
  return <p className="p-6 text-sm font-semibold text-rythu-800" role="status">{label}</p>;
}

function WorkspaceGate({ destination, children }: { destination: Destination; children: ReactNode }) {
  const user = useAppStore((state) => state.user);
  const workspace = getWorkspace(user);
  if (workspace.links.includes(destination)) return <>{children}</>;
  return <Navigate to={destinations[user.isAuthenticated ? workspace.home : 'login'].path} replace />;
}

function MarketplaceLayout() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const isSidebarOpen = useAppStore((state) => state.isSidebarOpen);
  const user = useAppStore((state) => state.user);
  const workspace = getWorkspace(user);
  const canCheckout = workspace.tools.includes('checkout');
  const openCart = () => setIsCartOpen(true);
  const pages: Partial<Record<Destination, ReactNode>> = {
    market: <MarketplacePage onOpenCart={openCart} />,
    prices: <PriceComparisonPage />,
    deals: <ExpiryDealsPage onOpenCart={openCart} />,
    farm: <FarmerDashboardPage />,
    inventory: <InventoryManagementPage />,
    land: <FarmerOnboardingPage />,
    addCrop: <AddProductPage />,
    orders: <OrdersPage onOpenCart={openCart} />,
    account: <AccountPage />,
    admin: <AdminPage />,
    wholesale: <B2BWholesalePage />,
    delivery: <DeliveryFleetPage />
  };

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
      <Sidebar />
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${isSidebarOpen ? 'lg:pl-72' : 'lg:pl-0'}`}>
        <Navbar onOpenCart={openCart} />
        <main className="flex-1 max-w-7xl w-full mx-auto p-3.5 sm:p-5 md:pb-12">
          <Suspense fallback={<LoadingPage />}>
            <Routes>
              {(Object.keys(pages) as Destination[]).map((destination) => (
                <Route
                  key={destination}
                  path={destinations[destination].path}
                  element={<WorkspaceGate destination={destination}>{pages[destination]}</WorkspaceGate>}
                />
              ))}
              <Route path="*" element={<Navigate to={destinations[workspace.home].path} replace />} />
            </Routes>
          </Suspense>
        </main>
        <BottomNav />
      </div>
      {workspace.tools.includes('voice') && <VoiceAssistantModal />}
      {canCheckout && <CartModal key={user.userId} isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />}
    </div>
  );
}

export function App() {
  const { lang, notification, clearNotification, loginUser, logout } = useAppStore();
  const [restoring, setRestoring] = useState(() => Boolean(localStorage.getItem('rc_token')));

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const token = localStorage.getItem('rc_token');
    if (!token) {
      setRestoring(false);
      return;
    }

    const controller = new AbortController();
    apiClient.get('/auth/me', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted || localStorage.getItem('rc_token') !== token) return;

      loginUser({
        userId: data.id,
        fullName: data.full_name ?? '',
        phone: data.phone,
        role: data.role,
        tenantId: data.tenant_id,
        district: data.district ?? '',
        demoAccount: data.demo_account === true,
        token
      });
    }).catch((error: unknown) => {
      if (controller.signal.aborted || localStorage.getItem('rc_token') !== token) return;
      if (isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) logout();
    }).finally(() => {
      if (!controller.signal.aborted) setRestoring(false);
    });

    return () => controller.abort();
  }, [loginUser, logout]);

  return (
    <BrowserRouter>
      {notification && (
        <div className="fixed top-16 inset-x-4 max-w-sm mx-auto z-50 bg-rythu-950 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center justify-between gap-3">
          <div role="status" className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{notification}</span>
          </div>
          <button onClick={clearNotification} aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'} className="text-rythu-200 hover:text-white p-2">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={restoring ? <LoadingPage /> : <MarketplaceLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
