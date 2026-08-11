import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Order } from '../../../shared/types';
import OrderTimer from './OrderTimer';

interface Props {
  order: Order;
  statusColor: string;
  onAction?: (id: number) => void;
  actionLabel?: string;
  readonly?: boolean;
}

export default function OrderCard({ order, statusColor, onAction, actionLabel, readonly }: Props) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);

  const handleAction = () => {
    if (!onAction) return;
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    onAction(order.id);
    setConfirming(false);
  };

  const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      className="bg-[#1A1D24] rounded-xl border border-white/5 hover:border-white/10 transition-all animate-fade-in-up"
      style={{ borderLeft: `4px solid ${statusColor}` }}
    >
      {/* 订单头部 */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-white font-bold text-lg tracking-wider" style={{ fontFamily: 'monospace' }}>
              #{order.order_no}
            </span>
            <span className="text-white/30 text-xs">
              {t('kitchen.itemsCount', { count: totalItems })}
            </span>
          </div>
          <OrderTimer createdAt={order.created_at} />
        </div>
        <div className="text-[#FF6B2B] font-bold text-xl">
          ¥{order.total_price.toFixed(2)}
        </div>
      </div>

      {/* 商品列表 */}
      <div className="px-4 py-2 space-y-1.5">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-white/80">
              <span className="bg-white/10 text-white/50 text-xs px-1.5 py-0.5 rounded">
                x{item.quantity}
              </span>
              <span>{item.product_name}</span>
            </div>
            <div className="text-white/40 text-xs">
              {item.spec && <span className="mr-2">{item.spec}</span>}
              ¥{(item.price * item.quantity).toFixed(2)}
            </div>
          </div>
        ))}
      </div>

      {/* 操作按钮 */}
      {!readonly && onAction && actionLabel && (
        <div className="px-4 pb-4 pt-2">
          <button
            onClick={handleAction}
            className={`w-full py-3 rounded-xl font-bold text-base transition-all duration-200 ${
              confirming
                ? 'bg-[#FF4D4F] text-white shadow-lg shadow-[#FF4D4F]/30'
                : 'text-white hover:shadow-lg'
            }`}
            style={{
              backgroundColor: confirming ? undefined : `${statusColor}20`,
              border: `1px solid ${statusColor}40`,
            }}
          >
            {confirming ? t('kitchen.confirmAction', { action: actionLabel }) : actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
