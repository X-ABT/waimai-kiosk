import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';
import { ApiResponse, Category } from '../../../shared/types';
import { parseProduct } from '../utils/db';

export function createCategoryRoutes(db: Database.Database): Router {
  const router = Router();

  // 获取所有分类（含商品列表）
  router.get('/', (_req: Request, res: Response) => {
    const categories = db.prepare(
      'SELECT * FROM categories ORDER BY sort_order ASC'
    ).all() as Category[];

    const products = db.prepare(
      'SELECT * FROM products WHERE is_available = 1 ORDER BY sort_order ASC'
    ).all() as Record<string, unknown>[];

    const result = categories.map(cat => ({
      ...cat,
      products: products.filter((p) => p.category_id === cat.id).map(parseProduct)
    }));

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  });

  return router;
}
