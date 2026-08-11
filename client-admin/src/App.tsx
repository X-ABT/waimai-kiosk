import { useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, Layout, Menu, Button, theme } from 'antd';
import { ShopOutlined, UnorderedListOutlined, OrderedListOutlined, SettingOutlined, DesktopOutlined } from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CategoryPage from './pages/CategoryPage';
import ProductPage from './pages/ProductPage';
import OrderPage from './pages/OrderPage';
import SettingsPage from './pages/SettingsPage';

const { Sider, Content, Header } = Layout;

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();

  const menuItems = [
    { key: '/admin/categories', icon: <UnorderedListOutlined />, label: t('admin.categoryMgr') },
    { key: '/admin/products', icon: <ShopOutlined />, label: t('admin.productMgr') },
    { key: '/admin/orders', icon: <OrderedListOutlined />, label: t('admin.orderMgr') },
    // 注意：admin.settings 是嵌套翻译对象，菜单 label 用字符串键 settingsTitle
    { key: '/admin/settings', icon: <SettingOutlined />, label: t('admin.settingsTitle') },
    { key: 'kitchen', icon: <DesktopOutlined />, label: t('admin.kitchenView') },
  ];

  const selectedKey = (() => {
    if (location.pathname.startsWith('/admin/products')) return '/admin/products';
    if (location.pathname.startsWith('/admin/orders')) return '/admin/orders';
    if (location.pathname.startsWith('/admin/settings')) return '/admin/settings';
    return '/admin/categories';
  })();

  const headerTitle = (() => {
    if (location.pathname.includes('products')) return t('admin.products');
    if (location.pathname.includes('orders')) return t('admin.orders');
    if (location.pathname.includes('settings')) return t('admin.settingsTitle');
    return t('admin.categories');
  })();

  return (
    <Layout className="h-screen">
      <Sider width={220} theme="dark" style={{ background: '#14161C' }}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <span className="text-2xl">🍔</span>
          <div>
            <div className="text-white font-bold text-base">{t('admin.logo')}</div>
            <div className="text-white/30 text-xs">{t('admin.logoSub')}</div>
          </div>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => {
            if (key === 'kitchen') {
              // 部署形态为单服务同源，/kitchen 指向厨房看板（本地 dev 需 5174 时由 vite 代理/自行调整）
              window.open('/kitchen', '_blank');
              return;
            }
            navigate(key);
          }}
          style={{ background: 'transparent', borderRight: 'none' }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#1A1D23', padding: '0 28px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 className="text-white text-lg font-bold m-0">
            {headerTitle}
          </h1>
          <div className="flex items-center gap-2">
            <Button
              type={i18n.language === 'zh' ? 'primary' : 'default'}
              size="small"
              ghost={i18n.language !== 'zh'}
              onClick={() => i18n.changeLanguage('zh')}
              style={i18n.language === 'zh' ? {} : { borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.45)' }}
            >
              🇨🇳 中文
            </Button>
            <Button
              type={i18n.language === 'en' ? 'primary' : 'default'}
              size="small"
              ghost={i18n.language !== 'en'}
              onClick={() => i18n.changeLanguage('en')}
              style={i18n.language === 'en' ? {} : { borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.45)' }}
            >
              🇺🇸 English
            </Button>
          </div>
        </Header>
        <Content style={{ background: '#0D0F13', padding: '24px', overflow: 'auto' }}>
          <Routes>
            <Route path="/admin/categories" element={<CategoryPage />} />
            <Route path="/admin/products" element={<ProductPage />} />
            <Route path="/admin/orders" element={<OrderPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/admin/categories" replace />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  );
}

function App() {
  const { i18n } = useTranslation();

  const antdLocale = useMemo(() => {
    return i18n.language === 'en' ? enUS : zhCN;
  }, [i18n.language]);

  return (
    <ConfigProvider
      locale={antdLocale}
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#FF6B2B',
          borderRadius: 8,
          colorBgContainer: '#1A1D23',
          colorBgElevated: '#262A33',
          colorBorder: 'rgba(255,255,255,0.08)',
        },
      }}
    >
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
