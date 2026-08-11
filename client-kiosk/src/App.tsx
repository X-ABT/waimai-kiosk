import { BrowserRouter, Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import MenuPage from './pages/MenuPage';
import CheckoutPage from './pages/CheckoutPage';
import SuccessPage from './pages/SuccessPage';
import { CartProvider } from './hooks/useCart';

// 生产部署在 /kiosk 子路径（vite base），本地 dev 为 /，basename 跟随构建配置
const BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/';

function App() {
  return (
    <CartProvider>
      <BrowserRouter basename={BASENAME}>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/success" element={<SuccessPage />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
