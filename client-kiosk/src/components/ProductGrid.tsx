import { useTranslation } from 'react-i18next';
import type { Product } from '../../../shared/types';
import ProductCard from './ProductCard';

interface Props {
  products: Product[];
  loading: boolean;
}

export default function ProductGrid({ products, loading }: Props) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-3 gap-5">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="rounded-2xl bg-white/5 animate-pulse h-[280px]" />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-white/30 text-lg">
        {t('menu.noProducts')}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="grid gap-5" style={{
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))'
      }}>
        {products.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
