import axios from 'axios';
import type { ApiResponse, Category, Product, Order, CreateOrderRequest, Setting } from '../../../shared/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    console.error('[API Error]', error.message);
    return Promise.reject(error);
  }
);

export async function getCategories(): Promise<(Category & { products: Product[] })[]> {
  const res = await api.get<ApiResponse>('/categories');
  return res.data.data as (Category & { products: Product[] })[];
}

export async function createOrder(data: CreateOrderRequest): Promise<Order> {
  const res = await api.post<ApiResponse>('/orders', data);
  return res.data.data as Order;
}

export async function getSettings(): Promise<Setting[]> {
  const res = await api.get<ApiResponse>('/admin/settings');
  return res.data.data as Setting[];
}

export default api;
