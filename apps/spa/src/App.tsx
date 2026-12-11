import { Navigate, Route, Routes } from 'react-router';

import { CartPage } from './features/cart/presentation/pages/CartPage';
import { ServiceModePage } from './features/cart/presentation/pages/ServiceModePage';
import { ArticlePage } from './features/catalog/presentation/pages/ArticlePage';
import { CategoriesPage } from './features/catalog/presentation/pages/CategoriesPage';
import { CategoryPage } from './features/catalog/presentation/pages/CategoryPage';
import { CommandPage } from './features/checkout/presentation/pages/CommandPage';
import { PaymentCanceledPage } from './features/checkout/presentation/pages/PaymentCanceledPage';
import { PaymentPage } from './features/checkout/presentation/pages/PaymentPage';
import { KitchenPage } from './features/kitchen/presentation/pages/KitchenPage';
import { WelcomePage } from './features/welcome/presentation/WelcomePage';
import { KioskLayout } from './layouts/KioskLayout';
import { KitchenLayout } from './layouts/KitchenLayout';
import { SiteLayout } from './layouts/SiteLayout';
import { Home } from './pages/Home';
import { paths } from './shared/paths';

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<h1>Page introuvable</h1>} />
      </Route>

      <Route element={<KioskLayout />}>
        <Route path={paths.home} element={<WelcomePage />} />
        <Route path={paths.categories} element={<CategoriesPage />} />
        <Route path={paths.category(':slug')} element={<CategoryPage />} />
        <Route path={paths.article(':id')} element={<ArticlePage />} />
        <Route path={paths.cart} element={<CartPage />} />
        <Route path={paths.serviceMode} element={<ServiceModePage />} />
        <Route path={paths.payment} element={<PaymentPage />} />
        <Route path={paths.command} element={<CommandPage />} />
      </Route>

      <Route element={<KitchenLayout />}>
        <Route path={paths.kitchen} element={<KitchenPage />} />
      </Route>

      {/* Return URLs of Stripe, see PAYMENT_*_URL in .env.example. The command
          page waits for the real status: the URL alone proves nothing */}
      <Route
        path="/payment/success"
        element={<Navigate to={paths.command} replace />}
      />
      <Route path="/payment/cancel" element={<PaymentCanceledPage />} />
    </Routes>
  );
}
