import { useState, useEffect, useCallback } from 'react';
import { OrderStatus, type Order } from '../../../shared/types';
import { getOrders, updateOrderStatus } from '../services/api';
import { playNotificationSound } from '../utils/notification';

export function useOrders() {
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [cookingOrders, setCookingOrders] = useState<Order[]>([]);
  const [doneOrders, setDoneOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // 初始化加载
  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const orders = await getOrders('pending,cooking');
      const pending: Order[] = [];
      const cooking: Order[] = [];
      orders.forEach(o => {
        if (o.status === 'pending') pending.push(o);
        else if (o.status === 'cooking') cooking.push(o);
      });
      setPendingOrders(pending);
      setCookingOrders(cooking);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  // 新订单添加到pending队列
  const addNewOrder = useCallback((order: Order) => {
    setPendingOrders(prev => [order, ...prev]);
    playNotificationSound();
  }, []);

  // 状态更新
  const handleStatusUpdate = useCallback((data: { id: number; status: string }) => {
    if (data.status === 'cooking') {
      // 从pending移到cooking
      setPendingOrders(prev => {
        const order = prev.find(o => o.id === data.id);
        if (order) {
          setCookingOrders(c => [{ ...order, status: OrderStatus.COOKING }, ...c]);
          return prev.filter(o => o.id !== data.id);
        }
        return prev;
      });
    } else if (data.status === 'done') {
      // 从cooking移到done
      setCookingOrders(prev => {
        const order = prev.find(o => o.id === data.id);
        if (order) {
          setDoneOrders(d => [{ ...order, status: OrderStatus.DONE }, ...d]);
          return prev.filter(o => o.id !== data.id);
        }
        return prev;
      });
    }
  }, []);

  const changeStatus = useCallback(async (orderId: number, newStatus: string) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      // 本地乐观更新
      handleStatusUpdate({ id: orderId, status: newStatus });
    } catch (err) {
      console.error('状态更新失败', err);
    }
  }, [handleStatusUpdate]);

  return {
    pendingOrders, cookingOrders, doneOrders,
    loading, addNewOrder, handleStatusUpdate, changeStatus,
    reload: loadOrders
  };
}
