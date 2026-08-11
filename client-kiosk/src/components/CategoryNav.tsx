import { useTranslation } from 'react-i18next';
import type { Category } from '../../../shared/types';

interface Props {
  categories: Category[];
  activeId: number | null;
  onSelect: (id: number | null) => void;
  loading: boolean;
}

export default function CategoryNav({ categories, activeId, onSelect, loading }: Props) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="w-[180px] bg-[#1f232b] border-r border-white/10 shrink-0 flex flex-col p-3 gap-2">
        {[1,2,3,4].map(i => (
          <div key={i} className="h-[72px] rounded-xl bg-white/5 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="w-[180px] bg-[#1f232b] border-r border-white/10 shrink-0 flex flex-col">
      {/* Logo区 */}
      <div className="p-4 border-b border-white/10">
        <div className="text-center">
          <span className="text-3xl">🍔</span>
          <div className="text-xs text-white/40 mt-1">{t('menu.whatToEat')}</div>
        </div>
      </div>

      {/* 分类列表 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {/* 全部 */}
        <button
          onClick={() => onSelect(null)}
          className={`w-full kiosk-btn flex-col gap-1 py-3 ${
            activeId === null
              ? 'bg-gradient-to-br from-[#FF6B2B] to-[#E55A1E] text-white shadow-lg shadow-[#FF6B2B]/20'
              : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white/80'
          }`}
        >
          <span className="text-2xl">📋</span>
          <span className="text-sm font-semibold">{t('menu.allCategories')}</span>
        </button>

        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className={`w-full kiosk-btn flex-col gap-1 py-3 ${
              activeId === cat.id
                ? 'bg-gradient-to-br from-[#FF6B2B] to-[#E55A1E] text-white shadow-lg shadow-[#FF6B2B]/20'
                : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white/80'
            }`}
          >
            <span className="text-xl">
              {cat.name.includes('汉堡') ? '🍔' : cat.name.includes('小食') ? '🍟' : cat.name.includes('饮品') ? '🥤' : '🎁'}
            </span>
            <span className="text-sm font-semibold">{cat.name}</span>
          </button>
        ))}
      </div>

      {/* 底部提示 */}
      <div className="p-3 border-t border-white/10">
        <div className="text-center text-white/25 text-xs">{t('menu.selfService')}</div>
      </div>
    </div>
  );
}
