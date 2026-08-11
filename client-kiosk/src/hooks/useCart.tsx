import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { Product, CartItem, DineType } from '../../../shared/types';

interface CartContextType {
  items: CartItem[];
  dineType: DineType;
  setDineType: (type: DineType) => void;
  packagingFee: number;
  setPackagingFee: (fee: number) => void;
  addToCart: (product: Product, spec: string | null) => void;
  removeFromCart: (index: number) => void;
  updateQuantity: (index: number, quantity: number) => void;
  clearCart: () => void;
  itemCount: number;
  subTotal: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [dineType, setDineType] = useState<DineType>('dine_in');
  const [packagingFee, setPackagingFee] = useState<number>(0);

  const addToCart = useCallback((product: Product, spec: string | null) => {
    setItems(prev => {
      // 检查是否已有相同商品和规格
      const existingIndex = prev.findIndex(
        item => item.product.id === product.id && item.selectedSpec === spec
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1
        };
        return updated;
      }
      return [...prev, { product, selectedSpec: spec, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  }, []);

  const updateQuantity = useCallback((index: number, quantity: number) => {
    if (quantity <= 0) {
      setItems(prev => prev.filter((_, i) => i !== index));
      return;
    }
    setItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], quantity };
      return updated;
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setDineType('dine_in');
    setPackagingFee(0);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  const totalPrice = useMemo(
    () => subTotal + (dineType === 'takeaway' ? packagingFee : 0),
    [subTotal, dineType, packagingFee]
  );

  return (
    <CartContext.Provider value={{
      items, dineType, setDineType, packagingFee, setPackagingFee,
      addToCart, removeFromCart, updateQuantity, clearCart,
      itemCount, subTotal, totalPrice
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
