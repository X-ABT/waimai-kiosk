import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCart } from '../hooks/useCart';
import { createOrder } from '../services/api';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { items, totalPrice, subTotal, dineType, packagingFee, clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const order = await createOrder({
        items: items.map(item => ({
          product_id: item.product.id,
          product_name: item.product.name,
          spec: item.selectedSpec,
          price: item.product.price,
          quantity: item.quantity
        })),
        total_price: totalPrice,
        dine_type: dineType,
        packaging_fee: dineType === 'takeaway' ? packagingFee : 0
      });
      clearCart();
      navigate('/success', { state: { orderNo: order.order_no, orderId: order.id } });
    } catch {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    navigate('/menu', { replace: true });
    return null;
  }

  const dineLabel = dineType === 'takeaway'
    ? `🛍️ ${t('checkout.takeaway')}`
    : `🍽️ ${t('checkout.dineIn')}`;

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-[#1A1D23] via-[#1f232b] to-[#1A1D23]">
      <div className="w-full max-w-[640px] bg-[#262A33]/80 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl p-10 mx-4">
        {/* 标题 */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">{t('checkout.title')}</h1>
          <div className="flex items-center justify-center gap-3">
            <p className="text-white/40">{t('checkout.title')}</p>
            <span className={`
              px-3 py-0.5 rounded-full text-xs font-bold
              ${dineType === 'takeaway'
                ? 'bg-[#FF8C42]/20 text-[#FF8C42] border border-[#FF8C42]/30'
                : 'bg-[#FF6B2B]/20 text-[#FF6B2B] border border-[#FF6B2B]/30'
              }
            `}>
              {dineLabel}
            </span>
          </div>
        </div>

        {/* 订单明细 */}
        <div className="space-y-3 mb-8 max-h-[400px] overflow-y-auto">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/8 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-white text-lg truncate">{item.product.name}</div>
                {item.selectedSpec && (
                  <div className="text-[#FF8C42] text-sm mt-1">{item.selectedSpec}</div>
                )}
              </div>
              <div className="flex items-center gap-6 ml-4">
                <span className="text-white/50 text-sm">x{item.quantity}</span>
                <span className="text-[#FF6B2B] font-bold text-lg whitespace-nowrap">
                  ¥{(item.product.price * item.quantity).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* 费用明细 */}
        <div className="space-y-3 mb-8">
          <div className="flex items-center justify-between px-1">
            <span className="text-white/50 text-base">{t('checkout.subtotal')}</span>
            <span className="text-white font-semibold text-lg">¥{subTotal.toFixed(2)}</span>
          </div>
          {dineType === 'takeaway' && packagingFee > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-white/50 text-base">{t('checkout.packagingFee')}</span>
              <span className="text-[#FF8C42] font-semibold text-lg">+¥{packagingFee.toFixed(2)}</span>
            </div>
          )}
          <div className="border-t border-white/10 pt-3 flex items-center justify-between px-1">
            <span className="text-white/60 text-lg">{t('checkout.total')}</span>
            <span className="text-[#FF6B2B] font-bold text-3xl">¥{totalPrice.toFixed(2)}</span>
          </div>
        </div>

        {/* 按钮 */}
        <div className="flex gap-4">
          <button
            onClick={() => navigate('/menu')}
            className="flex-1 kiosk-btn bg-white/8 text-white/70 hover:bg-white/12 text-lg py-4"
          >
            {t('checkout.backToMenu')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-[2] kiosk-btn bg-gradient-to-r from-[#FF6B2B] to-[#FF8C42] text-white text-xl py-4 shadow-lg shadow-[#FF6B2B]/25 disabled:opacity-50"
          >
            {submitting ? t('common.loading') : t('checkout.submitOrder')}
          </button>
        </div>
      </div>
    </div>
  );
}
