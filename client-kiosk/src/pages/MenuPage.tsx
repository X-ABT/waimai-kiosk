import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCategories } from '../hooks/useCategories';
import { useCart } from '../hooks/useCart';
import { getSettings } from '../services/api';
import CategoryNav from '../components/CategoryNav';
import ProductGrid from '../components/ProductGrid';
import CartPanel from '../components/CartPanel';

export default function MenuPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { categories, loading } = useCategories();
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const { items, itemCount, totalPrice, dineType, setDineType, setPackagingFee } = useCart();

  // 如果没有选择就餐方式，重定向到欢迎页
  useEffect(() => {
    if (!dineType) {
      navigate('/', { replace: true });
    }
  }, [dineType, navigate]);

  // 加载打包费设置
  useEffect(() => {
    if (dineType === 'takeaway') {
      getSettings().then(settings => {
        const feeSetting = settings.find(s => s.key === 'packaging_fee');
        if (feeSetting) {
          setPackagingFee(parseFloat(feeSetting.value) || 0);
        }
      }).catch(() => {
        // 使用默认值
        setPackagingFee(2.00);
      });
    }
  }, [dineType, setPackagingFee]);

  const currentCategory = activeCategory !== null
    ? categories.find(c => c.id === activeCategory) || null
    : null;

  const allProducts = activeCategory !== null && currentCategory
    ? currentCategory.products
    : categories.flatMap(c => c.products);

  const categoryDisplayName = currentCategory
    ? currentCategory.name
    : t('menu.allCategories');

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* 左侧分类导航 */}
      <CategoryNav
        categories={categories}
        activeId={activeCategory}
        onSelect={setActiveCategory}
        loading={loading}
      />

      {/* 中间商品区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between px-8 py-4 border-b border-white/10 bg-[#1A1D23]/95 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-[28px] font-bold bg-gradient-to-r from-[#FF6B2B] to-[#FF8C42] bg-clip-text text-transparent">
              {categoryDisplayName}
            </h1>
            {activeCategory === null && (
              <span className="text-white/40 text-sm">{t('menu.allCategories')}</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {/* 就餐方式标签 */}
            <button
              onClick={() => { setDineType('dine_in'); navigate('/', { replace: true }); }}
              className="text-white/50 text-sm hover:text-white/80 transition-colors"
            >
              ← {t('menu.back')}
            </button>
            <span className={`
              px-4 py-1.5 rounded-full text-sm font-bold
              ${dineType === 'takeaway'
                ? 'bg-[#FF8C42]/20 text-[#FF8C42] border border-[#FF8C42]/30'
                : 'bg-[#FF6B2B]/20 text-[#FF6B2B] border border-[#FF6B2B]/30'
              }
            `}>
              {dineType === 'takeaway' ? `🛍️ ${t('checkout.takeaway')}` : `🍽️ ${t('checkout.dineIn')}`}
            </span>
          </div>
        </div>

        {/* 商品网格 */}
        <ProductGrid products={allProducts} loading={loading} />
      </div>

      {/* 右侧购物车 */}
      <CartPanel items={items} itemCount={itemCount} totalPrice={totalPrice} />
    </div>
  );
}
