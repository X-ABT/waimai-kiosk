import { useState, useEffect } from 'react';
import type { Category, Product } from '../../../shared/types';
import { getCategories } from '../services/api';

export function useCategories() {
  const [categories, setCategories] = useState<(Category & { products: Product[] })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getCategories().then(data => {
      if (!cancelled) {
        setCategories(data);
        setLoading(false);
      }
    }).catch(() => setLoading(false));
    return () => { cancelled = true; };
  }, []);

  return { categories, loading };
}
