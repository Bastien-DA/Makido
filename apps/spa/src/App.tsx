import { Navigate, Route, Routes } from 'react-router';

import { CartPage } from './features/cart/presentation/pages/CartPage';
import { ServiceModePage } from './features/cart/presentation/pages/ServiceModePage';
import { ArticlePage } from './features/catalog/presentation/pages/ArticlePage';
import { CategoriesPage } from './features/catalog/presentation/pages/CategoriesPage';
import { CategoryPage } from './features/catalog/presentation/pages/CategoryPage';
import { OrderPage } from './features/checkout/presentation/pages/OrderPage';
import { PaymentPage } from './features/checkout/presentation/pages/PaymentPage';
import { WelcomePage } from './features/welcome/presentation/WelcomePage';
import { KioskLayout } from './layouts/KioskLayout';
import { SiteLayout } from './layouts/SiteLayout';
import { Cuisine } from './pages/Cuisine';
import { Home } from './pages/Home';
import { paths } from './shared/paths';

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/cuisine" element={<Cuisine />} />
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
        <Route path={paths.order} element={<OrderPage />} />
      </Route>

      {/* Return URLs of Stripe, see PAYMENT_*_URL in .env.example. The order
          page waits for the real status: the URL alone proves nothing */}
      <Route
        path="/payment/success"
        element={<Navigate to={paths.order} replace />}
      />
      <Route
        path="/payment/cancel"
        element={
          <Navigate to={paths.payment} state={{ canceled: true }} replace />
        }
      />
    </Routes>
  );
}
