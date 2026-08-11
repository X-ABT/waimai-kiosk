import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../hooks/useCart';
import type { DineType } from '../../../shared/types';

export default function WelcomePage() {
  const navigate = useNavigate();
  const { setDineType } = useCart();
  const { t, i18n } = useTranslation();

  const handleSelect = (type: DineType) => {
    setDineType(type);
    navigate('/menu');
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-[#1A1D23] via-[#1f232b] to-[#1A1D23]">
      {/* 语言切换按钮 */}
      <div className="absolute top-6 right-6 flex gap-3 z-10">
        <button
          onClick={() => i18n.changeLanguage('zh')}
          className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
            i18n.language === 'zh'
              ? 'bg-[#FF6B2B] text-white shadow-lg shadow-[#FF6B2B]/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/70'
          }`}
        >
          🇨🇳 {t('lang.zh')}
        </button>
        <button
          onClick={() => i18n.changeLanguage('en')}
          className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
            i18n.language === 'en'
              ? 'bg-[#FF6B2B] text-white shadow-lg shadow-[#FF6B2B]/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/70'
          }`}
        >
          🇺🇸 {t('lang.en')}
        </button>
      </div>

      <div className="text-center">
        {/* 品牌标题 */}
        <div className="mb-4">
          <span className="text-6xl">🍔</span>
        </div>
        <h1 className="text-5xl font-bold bg-gradient-to-r from-[#FF6B2B] to-[#FF8C42] bg-clip-text text-transparent mb-3">
          {t('welcome.title')}
        </h1>
        <p className="text-white/40 text-xl mb-16">{t('welcome.subtitle')}</p>

        {/* 两个大号按钮 */}
        <div className="flex gap-10 justify-center">
          {/* 堂食 */}
          <button
            onClick={() => handleSelect('dine_in')}
            className="group w-72 h-72 rounded-3xl flex flex-col items-center justify-center gap-6
                       bg-gradient-to-b from-[#FF6B2B]/10 to-[#FF6B2B]/5
                       border-2 border-[#FF6B2B]/20 hover:border-[#FF6B2B]/60
                       shadow-xl hover:shadow-2xl hover:shadow-[#FF6B2B]/20
                       transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <span className="text-7xl group-hover:scale-110 transition-transform duration-300">
              🍽️
            </span>
            <div>
              <div className="text-3xl font-bold text-white mb-2">{t('checkout.dineIn')}</div>
              <div className="text-white/40 text-base">{t('welcome.tagline')}</div>
            </div>
          </button>

          {/* 打包 */}
          <button
            onClick={() => handleSelect('takeaway')}
            className="group w-72 h-72 rounded-3xl flex flex-col items-center justify-center gap-6
                       bg-gradient-to-b from-[#FF8C42]/10 to-[#FF8C42]/5
                       border-2 border-[#FF8C42]/20 hover:border-[#FF8C42]/60
                       shadow-xl hover:shadow-2xl hover:shadow-[#FF8C42]/20
                       transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <span className="text-7xl group-hover:scale-110 transition-transform duration-300">
              🛍️
            </span>
            <div>
              <div className="text-3xl font-bold text-white mb-2">{t('checkout.takeaway')}</div>
              <div className="text-white/40 text-base">{t('welcome.tagline')}</div>
            </div>
          </button>
        </div>

        {/* 底部提示 */}
        <p className="text-white/20 text-sm mt-16">{t('welcome.startBtn')}</p>
      </div>
    </div>
  );
}
