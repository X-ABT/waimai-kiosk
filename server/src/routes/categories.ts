import { Router, Request, Response, NextFunction } from 'express';
import type { Db } from '../db/pool';
import { ApiResponse, Category } from '../../../shared/types';
import { parseProduct } from '../utils/db';

/** 包装异步 handler, 让异常自动进入全局错误处理中间件 */
const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

export function createCategoryRoutes(db: Db): Router {
  const router = Router();

  // 获取所有分类（含商品列表）
  router.get('/', wrap(async (_req: Request, res: Response) => {
    const categories = await db.all<Category>(
      'SELECT * FROM categories ORDER BY sort_order ASC'
    );

    const products = await db.all<Record<string, unknown>>(
      'SELECT * FROM products WHERE is_available = 1 ORDER BY sort_order ASC'
    );

    const result = categories.map(cat => ({
      ...cat,
      products: products.filter((p) => p.category_id === cat.id).map(parseProduct)
    }));

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  }));

  return router;
}
