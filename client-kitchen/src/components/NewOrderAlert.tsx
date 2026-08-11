import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Order } from '../../../shared/types';

interface Props {
  order: Order;
  onDismiss: () => void;
}

export default function NewOrderAlert({ order, onDismiss }: Props) {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // 播放通知音效
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      const playBeep = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
        osc.start(start);
        osc.stop(start + duration);
      };
      playBeep(880, 0, 0.15);
      playBeep(1100, 0.15, 0.15);
      playBeep(1320, 0.3, 0.2);
    } catch {}

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="animate-slide-down absolute top-0 left-0 right-0 z-50 flex justify-center pt-4 pointer-events-none">
      <div className="bg-gradient-to-r from-[#FF6B2B] via-[#FF8C42] to-[#FF6B2B] rounded-2xl shadow-2xl shadow-[#FF6B2B]/40 px-8 py-5 pointer-events-auto animate-pulse-border border-4 border-[#F0C040]">
        <div className="flex items-center gap-6">
          {/* 图标 */}
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-3xl animate-bounce">
            🔔
          </div>

          {/* 订单信息 */}
          <div className="text-white">
            <div className="text-lg font-bold mb-1">{t('kitchen.newOrder')}</div>
            <div className="flex items-center gap-4">
              <span className="text-2xl font-bold tracking-wider" style={{ fontFamily: 'monospace' }}>
                #{order.order_no}
              </span>
              <span className="text-white/80">{t('kitchen.itemsCount', { count: totalItems })}</span>
              <span className="text-xl font-bold">¥{order.total_price.toFixed(2)}</span>
            </div>
          </div>

          {/* 关闭按钮 */}
          <button
            onClick={onDismiss}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
