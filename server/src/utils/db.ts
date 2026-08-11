import type { Product } from '../../../shared/types';

/** 将数据库行记录转换为 Product 类型，自动解析 JSON 字段 */
export function parseProduct(row: Record<string, unknown>): Product {
  return {
    id: row.id as number,
    category_id: row.category_id as number,
    name: row.name as string,
    price: row.price as number,
    image_url: row.image_url as string,
    specs: row.specs ? JSON.parse(row.specs as string) : null,
    is_available: Boolean(row.is_available),
    sort_order: row.sort_order as number,
    created_at: row.created_at as string | undefined,
  };
}
