export enum OrderStatus {
  PENDING = 'pending',
  COOKING = 'cooking',
  DONE = 'done'
}

export type DineType = 'dine_in' | 'takeaway';

export interface Category {
  id: number;
  name: string;
  sort_order: number;
  created_at?: string;
}

export interface ProductSpec {
  name: string;
  options: string[];
}

export interface Product {
  id: number;
  category_id: number;
  name: string;
  price: number;
  image_url: string;
  specs: ProductSpec[] | null;
  is_available: boolean;
  sort_order: number;
  created_at?: string;
}

export interface CartItem {
  product: Product;
  selectedSpec: string | null;
  quantity: number;
}

export interface OrderItem {
  id?: number;
  order_id?: number;
  product_id: number;
  product_name: string;
  spec: string | null;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  order_no: string;
  total_price: number;
  dine_type: DineType;
  packaging_fee: number;
  status: OrderStatus;
  items: OrderItem[];
  created_at: string;
  completed_at?: string;
}

export interface CreateOrderRequest {
  items: {
    product_id: number;
    product_name: string;
    spec: string | null;
    price: number;
    quantity: number;
  }[];
  total_price: number;
  dine_type: DineType;
  packaging_fee?: number;
}

export interface Setting {
  key: string;
  value: string;
  updated_at?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}
