import { Router, Request, Response, NextFunction } from 'express';
import type { Db } from '../db/pool';
import { ApiResponse } from '../../../shared/types';
import { parseProduct } from '../utils/db';

/** 包装异步 handler, 让异常自动进入全局错误处理中间件 */
const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

export function createProductRoutes(db: Db): Router {
  const router = Router();

  // 按分类获取商品
  router.get('/', wrap(async (req: Request, res: Response) => {
    const { category_id } = req.query;
    let products: Record<string, unknown>[];

    if (category_id) {
      products = await db.all<Record<string, unknown>>(
        'SELECT * FROM products WHERE category_id = $1 AND is_available = 1 ORDER BY sort_order ASC',
        [Number(category_id)]
      );
    } else {
      products = await db.all<Record<string, unknown>>(
        'SELECT * FROM products WHERE is_available = 1 ORDER BY sort_order ASC'
      );
    }

    const result = products.map(parseProduct);

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  }));

  return router;
}
