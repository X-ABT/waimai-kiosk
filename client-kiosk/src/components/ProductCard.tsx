import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Product } from '../../../shared/types';
import { useCart } from '../hooks/useCart';

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const { t } = useTranslation();
  const { addToCart } = useCart();
  const [selectedSpec, setSelectedSpec] = useState<string | null>(null);
  const [showSpec, setShowSpec] = useState(false);

  // 自动选择第一个规格选项
  const defaultSpec = product.specs && product.specs.length > 0
    ? `${product.specs[0].name}:${product.specs[0].options[0]}`
    : null;

  const handleAdd = () => {
    const spec = selectedSpec || defaultSpec;
    if (product.specs && product.specs.length > 0 && (!spec || selectedSpec === null)) {
      setShowSpec(true);
      return;
    }
    addToCart(product, spec);
    setShowSpec(false);
    setSelectedSpec(null);
  };

  const handleSpecSelect = (specKey: string) => {
    setSelectedSpec(specKey);
    addToCart(product, specKey);
    setShowSpec(false);
  };

  return (
    <div className="group relative rounded-2xl bg-gradient-to-b from-[#262A33] to-[#1f232b] border border-white/5 hover:border-[#FF6B2B]/30 overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-[#FF6B2B]/5 hover:-translate-y-1">
      {/* 商品图片 */}
      <div className="relative h-[160px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[#1f232b] via-transparent to-transparent z-10" />
        <img
          src={product.image_url || `https://placehold.co/400x300/262A33/FF6B2B?text=${encodeURIComponent(product.name)}`}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        {/* 价格标签 */}
        <div className="absolute top-3 right-3 z-20 bg-[#FF6B2B] text-white font-bold text-lg px-3 py-1 rounded-lg shadow-lg">
          ¥{product.price}
        </div>
      </div>

      {/* 商品信息 */}
      <div className="p-4">
        <h3 className="text-white font-semibold text-lg truncate">{product.name}</h3>

        {/* 规格选择 */}
        {showSpec && product.specs && product.specs.length > 0 && (
          <div className="mt-3 space-y-2">
            {product.specs.map((spec) => (
              <div key={spec.name}>
                <div className="text-white/40 text-xs mb-1.5">{spec.name}</div>
                <div className="flex flex-wrap gap-2">
                  {spec.options.map(opt => {
                    const specKey = `${spec.name}:${opt}`;
                    return (
                      <button
                        key={opt}
                        onClick={(e) => { e.stopPropagation(); handleSpecSelect(specKey); }}
                        className={`spec-tag ${selectedSpec === specKey ? 'selected' : ''}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 加入购物车按钮 */}
      <div className="px-4 pb-4">
        <button
          onClick={handleAdd}
          className="w-full kiosk-btn bg-gradient-to-r from-[#FF6B2B] to-[#FF8C42] text-white font-semibold text-base py-3 shadow-lg shadow-[#FF6B2B]/20 hover:shadow-xl hover:shadow-[#FF6B2B]/30"
        >
          + {t('cart.checkout')}
        </button>
      </div>
    </div>
  );
}
