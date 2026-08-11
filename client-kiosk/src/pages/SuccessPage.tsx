import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function SuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const orderNo = (location.state as { orderNo?: string })?.orderNo || '---';
  const [countdown, setCountdown] = useState(15);

  useEffect(() => {
    if (countdown <= 0) {
      navigate('/', { replace: true });
      return;
    }
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, navigate]);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-[#1A1D23] via-[#1f232b] to-[#1A1D23]">
      <div className="text-center">
        {/* 成功动画图标 */}
        <div className="mb-8 animate-bounce">
          <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-br from-[#52C41A] to-[#73d13d] flex items-center justify-center shadow-2xl shadow-[#52C41A]/30">
            <svg className="w-16 h-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>

        {/* 标题 */}
        <h1 className="text-3xl font-bold text-white mb-4">{t('success.title')}</h1>
        <p className="text-white/40 text-lg mb-10">{t('success.enjoy')}</p>

        {/* 取餐号 */}
        <div className="inline-block bg-gradient-to-br from-[#262A33] to-[#1f232b] rounded-3xl border-2 border-[#FF6B2B]/30 p-8 px-16 mb-10">
          <div className="text-white/40 text-sm mb-3">{t('success.orderNo')}</div>
          <div className="text-[#FF6B2B] font-bold text-[72px] leading-none tracking-widest" style={{ fontFamily: 'monospace' }}>
            {orderNo}
          </div>
        </div>

        {/* 倒计时 */}
        <div>
          <button
            onClick={() => navigate('/', { replace: true })}
            className="kiosk-btn bg-[#FF6B2B] hover:bg-[#E55A1E] text-white text-lg px-12 py-4 shadow-lg shadow-[#FF6B2B]/25 transition-all"
          >
            {t('success.backHome')}（{countdown}s）
          </button>
        </div>
      </div>
    </div>
  );
}
