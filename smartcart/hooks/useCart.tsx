import React, { createContext, useContext, useState, useCallback } from 'react';
import { CartItem, CartResponse, cartApi } from '../services/api';

interface CartContextType {
  items: CartItem[];
  total: number;
  itemCount: number;
  isLoading: boolean;
  refresh: () => Promise<void>;
  addItem: (productId: number, qty?: number) => Promise<void>;
  updateItem: (itemId: number, qty: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  checkout: () => Promise<{ transaction_id: number; total: number }>;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const data: CartResponse = await cartApi.get();
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      console.error('Cart refresh error', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const addItem = async (productId: number, qty = 1) => {
    await cartApi.add(productId, qty);
    await refresh();
  };

  const updateItem = async (itemId: number, qty: number) => {
    await cartApi.update(itemId, qty);
    await refresh();
  };

  const removeItem = async (itemId: number) => {
    await cartApi.remove(itemId);
    await refresh();
  };

  const clearCart = async () => {
    await cartApi.clear();
    setItems([]);
    setTotal(0);
  };

  const checkout = async () => {
    const res = await cartApi.checkout();
    setItems([]);
    setTotal(0);
    return { transaction_id: res.transaction_id, total: res.total };
  };

  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, total, itemCount, isLoading, refresh, addItem, updateItem, removeItem, clearCart, checkout }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
