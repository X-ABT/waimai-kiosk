import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { CartItem } from '../../../shared/types';
import CartItemComponent from './CartItem';
import { useCart } from '../hooks/useCart';

interface Props {
  items: CartItem[];
  itemCount: number;
  totalPrice: number;
}

export default function CartPanel({ items, itemCount, totalPrice }: Props) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { clearCart, updateQuantity, removeFromCart, subTotal, dineType, packagingFee } = useCart();

  return (
    <div className="w-[360px] bg-[#1f232b]/95 backdrop-blur-sm border-l border-white/10 shrink-0 flex flex-col">
      {/* 购物车标题 */}
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🛒</span>
            <h2 className="text-xl font-bold text-white">{t('cart.checkout')}</h2>
            <span className="bg-[#FF6B2B] text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[24px] text-center">
              {itemCount}
            </span>
          </div>
          {items.length > 0 && (
            <button
              onClick={clearCart}
              className="text-white/30 hover:text-red-400 text-sm transition-colors"
            >
              {t('cart.cleared')}
            </button>
          )}
        </div>
      </div>

      {/* 购物车列表 */}
      <div className="flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-white/25">
            <span className="text-5xl mb-4">🛒</span>
            <p className="text-sm">{t('cart.empty')}</p>
            <p className="text-xs mt-1">{t('cart.goMenu')}</p>
          </div>
        ) : (
          <div className="p-3 space-y-2">
            {items.map((item, idx) => (
              <CartItemComponent
                key={`${item.product.id}-${item.selectedSpec}-${idx}`}
                item={item}
                onQuantityChange={(qty) => updateQuantity(idx, qty)}
                onRemove={() => removeFromCart(idx)}
              />
            ))}
          </div>
        )}
      </div>

      {/* 底部结算栏 */}
      {items.length > 0 && (
        <div className="p-5 border-t border-white/10 bg-[#1f232b]">
          {/* 费用明细 */}
          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/50">{t('cart.subtotal')}</span>
              <span className="text-white/70">¥{subTotal.toFixed(2)}</span>
            </div>
            {dineType === 'takeaway' && packagingFee > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/50">{t('cart.packagingFee')}</span>
                <span className="text-[#FF8C42]">+¥{packagingFee.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-white/5 pt-2 flex items-center justify-between">
              <span className="text-white/80 text-base font-semibold">{t('checkout.total')}</span>
              <span className="text-[#FF6B2B] font-bold text-2xl">¥{totalPrice.toFixed(2)}</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            className="w-full kiosk-btn bg-gradient-to-r from-[#FF6B2B] via-[#FF7D3B] to-[#FF8C42] text-white font-bold text-xl py-4 rounded-xl shadow-xl shadow-[#FF6B2B]/30 hover:shadow-2xl hover:shadow-[#FF6B2B]/40 transition-all duration-300"
          >
            {t('cart.checkout')}
          </button>
          <div className="text-center mt-3">
            <span className="text-white/25 text-xs">{t('cart.itemsCount', { count: itemCount })}</span>
          </div>
        </div>
      )}
    </div>
  );
}
