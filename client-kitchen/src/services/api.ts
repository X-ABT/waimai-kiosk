import axios from 'axios';
import type { Order } from '../../../shared/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

export async function getOrders(status?: string): Promise<Order[]> {
  const params = status ? { status } : {};
  const res = await api.get('/orders', { params });
  return res.data.data as Order[];
}

export async function updateOrderStatus(id: number, status: string): Promise<void> {
  await api.put(`/orders/${id}/status`, { status });
}

export default api;
