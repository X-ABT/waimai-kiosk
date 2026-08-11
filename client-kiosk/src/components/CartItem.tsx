import type { CartItem } from '../../../shared/types';

interface Props {
  item: CartItem;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export default function CartItemComponent({ item, onQuantityChange, onRemove }: Props) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/8 transition-colors group">
      {/* 商品图 */}
      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-white/5">
        <img
          src={item.product.image_url || `https://placehold.co/56x56/262A33/FF6B2B?text=${encodeURIComponent(item.product.name.slice(0,2))}`}
          alt={item.product.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* 商品信息 */}
      <div className="flex-1 min-w-0">
        <div className="text-white font-medium text-sm truncate">{item.product.name}</div>
        {item.selectedSpec && (
          <div className="text-[#FF8C42] text-xs mt-0.5">{item.selectedSpec}</div>
        )}
        <div className="text-[#FF6B2B] font-semibold text-sm mt-1">¥{item.product.price}</div>
      </div>

      {/* 数量控制 */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => onQuantityChange(item.quantity - 1)}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-bold transition-colors"
        >
          -
        </button>
        <span className="text-white font-semibold text-sm w-6 text-center">{item.quantity}</span>
        <button
          onClick={() => onQuantityChange(item.quantity + 1)}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-[#FF6B2B]/30 text-white text-sm font-bold transition-colors"
        >
          +
        </button>
      </div>

      {/* 删除按钮 */}
      <button
        onClick={onRemove}
        className="w-8 h-8 flex items-center justify-center rounded-lg text-white/20 hover:text-red-400 hover:bg-red-400/10 transition-colors opacity-0 group-hover:opacity-100 shrink-0"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
