import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandPageLoader } from './components/BrandLoader';
import { BottomNav } from './components/BottomNav';
import { ServiceBookingModal } from './components/ServiceBookingModal';
import { SupportModals } from './components/SupportModals';
import { ToastContainer } from './components/ToastContainer';
import { TopNav } from './components/TopNav';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WishlistPage } from './pages/WishlistPage';
import { StoreProvider, useStore } from './store/useStore';

const AppShell: React.FC = () => {
  const { activeTab, selectedItemId, isPageLoading } = useStore();
  const isAdminRoute = window.location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <>
        <AdminPage />
        <ToastContainer />
      </>
    );
  }

  const viewKey = selectedItemId ? `item-${selectedItemId}` : activeTab;

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      {/* Custom branded U-cart spinning loader overlay */}
      <BrandPageLoader visible={isPageLoading} />

      {/* Minimalist fixed top bar (NO store name) */}
      <TopNav />

      {/* Main content area */}
      <main className="pt-16 pb-28 sm:pb-32">
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {selectedItemId ? (
              <ProductDetailPage />
            ) : activeTab === 'home' ? (
              <HomePage />
            ) : activeTab === 'categories' ? (
              <CategoriesPage />
            ) : activeTab === 'cart' ? (
              <CartPage />
            ) : activeTab === 'wishlist' ? (
              <WishlistPage />
            ) : (
              <AccountPage />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Glassmorphism floating bottom navigation bar (NO store name) */}
      {!selectedItemId && <BottomNav />}

      {/* Deep-orange toast feedback */}
      <ToastContainer />

      {/* Service booking escrow modal (services never enter cart) */}
      <ServiceBookingModal />

      {/* Live Chat & WhatsApp support modals */}
      <SupportModals />
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}

export default App;
