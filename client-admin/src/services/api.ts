import axios from 'axios';

const api = axios.create({
  baseURL: '/api/admin',
  timeout: 10000,
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    console.error('[Admin API Error]', error.message);
    return Promise.reject(error);
  }
);

// 分类
export async function getCategories() {
  const res = await api.get('/categories');
  return res.data.data;
}

export async function createCategory(data: { name: string; sort_order: number }) {
  const res = await api.post('/categories', data);
  return res.data;
}

export async function updateCategory(id: number, data: { name?: string; sort_order?: number }) {
  const res = await api.put(`/categories/${id}`, data);
  return res.data;
}

export async function deleteCategory(id: number) {
  const res = await api.delete(`/categories/${id}`);
  return res.data;
}

// 商品
export async function getProducts(params?: { keyword?: string; category_id?: number }) {
  const res = await api.get('/products', { params });
  return res.data.data;
}

export async function createProduct(data: {
  category_id: number;
  name: string;
  price: number;
  image_url?: string;
  specs?: { name: string; options: string[] }[];
  sort_order?: number;
}) {
  const res = await api.post('/products', data);
  return res.data;
}

export async function updateProduct(id: number, data: Record<string, unknown>) {
  const res = await api.put(`/products/${id}`, data);
  return res.data;
}

export async function deleteProduct(id: number) {
  const res = await api.delete(`/products/${id}`);
  return res.data;
}

// 系统设置
export async function getSettings() {
  const res = await api.get('/settings');
  return res.data.data;
}

export async function updateSetting(key: string, value: string) {
  const res = await api.put(`/settings/${key}`, { value });
  return res.data;
}

export default api;
