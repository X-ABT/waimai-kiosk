import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOrders } from '../hooks/useOrders';
import { useSocket } from '../hooks/useSocket';
import OrderQueue from '../components/OrderQueue';
import NewOrderAlert from '../components/NewOrderAlert';
import type { Order } from '../../../shared/types';

export default function KitchenPage() {
  const {
    pendingOrders, cookingOrders, doneOrders,
    loading, addNewOrder, handleStatusUpdate, changeStatus
  } = useOrders();
  const [alertOrder, setAlertOrder] = useState<Order | null>(null);
  const { t, i18n } = useTranslation();

  const handleNewOrder = (order: Order) => {
    addNewOrder(order);
    setAlertOrder(order);
    setTimeout(() => setAlertOrder(null), 4000);
  };

  const { reconnect } = useSocket(handleNewOrder, handleStatusUpdate);

  const pendingCount = pendingOrders.length;
  const cookingCount = cookingOrders.length;
  const totalActive = pendingCount + cookingCount;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0D0F13] overflow-hidden">
      {/* 新订单提醒 */}
      {alertOrder && (
        <NewOrderAlert order={alertOrder} onDismiss={() => setAlertOrder(null)} />
      )}

      {/* 顶部状态栏 */}
      <header className="bg-[#14161C] border-b border-white/5 px-8 py-4 shrink-0">
        <div className="flex items-center justify-between max-w-[1600px] mx-auto">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-bold text-white">
              <span className="text-[#F0C040] mr-2">👨‍🍳</span>
              {t('kitchen.title')}
            </h1>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#F0C040] animate-pulse" />
                <span className="text-white/60">{t('kitchen.pending')}</span>
                <span className="text-[#F0C040] font-bold text-lg">{pendingCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#4A90D9]" />
                <span className="text-white/60">{t('kitchen.preparing')}</span>
                <span className="text-[#4A90D9] font-bold text-lg">{cookingCount}</span>
              </div>
              <div className="w-px h-5 bg-white/10" />
              <span className="text-white/40">
                {t('kitchen.allOrders')}: <span className="text-white font-bold">{totalActive}</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* 语言切换 */}
            <div className="flex items-center gap-1 mr-2">
              <button
                onClick={() => i18n.changeLanguage('zh')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  i18n.language === 'zh'
                    ? 'bg-[#F0C040]/20 text-[#F0C040]'
                    : 'text-white/30 hover:text-white/60'
                }`}
              >
                🇨🇳 中文
              </button>
              <button
                onClick={() => i18n.changeLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  i18n.language === 'en'
                    ? 'bg-[#F0C040]/20 text-[#F0C040]'
                    : 'text-white/30 hover:text-white/60'
                }`}
              >
                🇺🇸 EN
              </button>
            </div>
            <div className="flex items-center gap-2 text-sm text-white/40">
              <div className="w-2 h-2 rounded-full bg-[#52C41A]" />
              {t('kitchen.online')}
            </div>
            <span className="text-white/20 text-sm">
              {new Date().toLocaleTimeString(i18n.language === 'en' ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </header>

      {/* 主区域 - 三列 */}
      <main className="flex-1 overflow-hidden p-4">
        {loading ? (
          <div className="h-full flex items-center justify-center text-white/30 text-lg">
            {t('common.loading')}
          </div>
        ) : (
          <div className="h-full flex gap-4 max-w-[1600px] mx-auto">
            {/* 待制作 */}
            <OrderQueue
              title={t('kitchen.pending')}
              orders={pendingOrders}
              statusColor="#F0C040"
              emptyText={t('kitchen.noOrders')}
              onAction={(id) => changeStatus(id, 'cooking')}
              actionLabel={t('kitchen.startPrepare')}
            />

            {/* 制作中 */}
            <OrderQueue
              title={t('kitchen.preparing')}
              orders={cookingOrders}
              statusColor="#4A90D9"
              emptyText={t('kitchen.noOrders')}
              onAction={(id) => changeStatus(id, 'done')}
              actionLabel={t('kitchen.finish')}
            />

            {/* 已出餐 */}
            <OrderQueue
              title={t('kitchen.completed')}
              orders={doneOrders.slice(0, 20)}
              statusColor="#52C41A"
              emptyText={t('kitchen.noOrders')}
              readonly
            />
          </div>
        )}
      </main>

      {/* 底部信息栏 */}
      <footer className="bg-[#14161C] border-t border-white/5 px-8 py-2 shrink-0">
        <div className="flex items-center justify-between max-w-[1600px] mx-auto text-xs text-white/25">
          <span>{t('kitchen.orderDisplay')} v1.0</span>
          <span>{t('kitchen.completed')}: {doneOrders.length}</span>
        </div>
      </footer>
    </div>
  );
}
