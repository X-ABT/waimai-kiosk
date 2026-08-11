import api from './api';
import type { Order } from '../../../shared/types';

/** 获取订单列表（可选按状态筛选） */
export async function getOrders(status?: string): Promise<Order[]> {
  const params = status ? { status } : {};
  const res = await api.get('/orders', { params });
  return res.data.data;
}

/** 更新订单状态 */
export async function updateOrderStatus(id: number, status: string): Promise<void> {
  await api.put(`/orders/${id}/status`, { status });
}
