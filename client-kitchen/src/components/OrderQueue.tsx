import type { Order } from '../../../shared/types';
import OrderCard from './OrderCard';

interface Props {
  title: string;
  orders: Order[];
  statusColor: string;
  emptyText: string;
  onAction?: (id: number) => void;
  actionLabel?: string;
  readonly?: boolean;
}

export default function OrderQueue({ title, orders, statusColor, emptyText, onAction, actionLabel, readonly }: Props) {
  return (
    <div className="flex-1 flex flex-col bg-[#14161C] rounded-2xl border border-white/5 overflow-hidden">
      {/* 列标题 */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-white/5 shrink-0" style={{ borderLeft: `4px solid ${statusColor}` }}>
        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: statusColor }} />
        <h2 className="text-lg font-bold text-white">{title}</h2>
        <span className="bg-white/10 text-white/50 text-xs px-2 py-0.5 rounded-full">
          {orders.length}
        </span>
      </div>

      {/* 订单列表 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-white/20">
            <span className="text-4xl mb-3">📭</span>
            <p className="text-sm">{emptyText}</p>
          </div>
        ) : (
          orders.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              statusColor={statusColor}
              onAction={onAction}
              actionLabel={actionLabel}
              readonly={readonly}
            />
          ))
        )}
      </div>
    </div>
  );
}
