import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';
import { ApiResponse } from '../../../shared/types';
import { parseProduct } from '../utils/db';

export function createProductRoutes(db: Database.Database): Router {
  const router = Router();

  // 按分类获取商品
  router.get('/', (req: Request, res: Response) => {
    const { category_id } = req.query;
    let products: Record<string, unknown>[];

    if (category_id) {
      products = db.prepare(
        'SELECT * FROM products WHERE category_id = ? AND is_available = 1 ORDER BY sort_order ASC'
      ).all(Number(category_id)) as Record<string, unknown>[];
    } else {
      products = db.prepare(
        'SELECT * FROM products WHERE is_available = 1 ORDER BY sort_order ASC'
      ).all() as Record<string, unknown>[];
    }

    const result = products.map(parseProduct);

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  });

  return router;
}
