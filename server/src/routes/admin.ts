import { Router, Request, Response, NextFunction } from 'express';
import type { Db } from '../db/pool';
import { ApiResponse } from '../../../shared/types';
import { parseProduct } from '../utils/db';
import { broadcastOrderUpdate } from '../socket/orderSocket';
import { OrderStatus } from '../../../shared/types';

/** 包装异步 handler, 让异常自动进入全局错误处理中间件 */
const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

export function createAdminRoutes(db: Db): Router {
  const router = Router();

  // ============ 分类管理 ============

  // 获取所有分类（含商品数量）
  router.get('/categories', wrap(async (_req: Request, res: Response) => {
    const categories = await db.all<Record<string, unknown>>(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY c.sort_order ASC
    `);
    // pg 的 COUNT 返回 string, 统一转 number 保持 API 形状
    const data = categories.map(c => ({ ...c, product_count: Number(c.product_count) }));

    const response: ApiResponse = { success: true, data };
    res.json(response);
  }));

  // 新增分类
  router.post('/categories', wrap(async (req: Request, res: Response) => {
    const { name, sort_order = 0 } = req.body;

    if (!name || !name.trim()) {
      const response: ApiResponse = { success: false, message: '分类名称不能为空' };
      res.status(400).json(response);
      return;
    }

    const result = await db.run(
      'INSERT INTO categories (name, sort_order) VALUES ($1, $2)',
      [name.trim(), sort_order]
    );

    const response: ApiResponse = { success: true, data: { id: result.lastInsertRowid } };
    res.status(201).json(response);
  }));

  // 编辑分类
  router.put('/categories/:id', wrap(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, sort_order } = req.body;

    const existing = await db.get<Record<string, unknown>>(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );
    if (!existing) {
      const response: ApiResponse = { success: false, message: '分类不存在' };
      res.status(404).json(response);
      return;
    }

    if (name !== undefined) {
      await db.run('UPDATE categories SET name = $1 WHERE id = $2', [name, id]);
    }
    if (sort_order !== undefined) {
      await db.run('UPDATE categories SET sort_order = $1 WHERE id = $2', [sort_order, id]);
    }

    const response: ApiResponse = { success: true };
    res.json(response);
  }));

  // 删除分类
  router.delete('/categories/:id', wrap(async (req: Request, res: Response) => {
    const { id } = req.params;

    const existing = await db.get<Record<string, unknown>>(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );
    if (!existing) {
      const response: ApiResponse = { success: false, message: '分类不存在' };
      res.status(404).json(response);
      return;
    }

    await db.run('DELETE FROM categories WHERE id = $1', [id]);

    const response: ApiResponse = { success: true };
    res.json(response);
  }));

  // ============ 商品管理 ============

  // 获取商品列表
  router.get('/products', wrap(async (req: Request, res: Response) => {
    const { keyword, category_id } = req.query;

    let sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (keyword) {
      params.push(`%${keyword}%`);
      sql += ` AND p.name LIKE $${params.length}`;
    }
    if (category_id) {
      params.push(Number(category_id));
      sql += ` AND p.category_id = $${params.length}`;
    }

    sql += ' ORDER BY p.sort_order ASC';

    const products = await db.all<Record<string, unknown>>(sql, params);
    const result = products.map(parseProduct);

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  }));

  // 新增商品
  router.post('/products', wrap(async (req: Request, res: Response) => {
    const { category_id, name, price, image_url, specs, sort_order = 0 } = req.body;

    if (!name || !name.trim()) {
      const response: ApiResponse = { success: false, message: '商品名称不能为空' };
      res.status(400).json(response);
      return;
    }
    if (!price || price <= 0) {
      const response: ApiResponse = { success: false, message: '价格必须大于0' };
      res.status(400).json(response);
      return;
    }

    const specsJson = specs ? JSON.stringify(specs) : null;

    const result = await db.run(
      'INSERT INTO products (category_id, name, price, image_url, specs, is_available, sort_order) VALUES ($1, $2, $3, $4, $5, 1, $6)',
      [category_id || null, name.trim(), price, image_url || null, specsJson, sort_order]
    );

    const response: ApiResponse = { success: true, data: { id: result.lastInsertRowid } };
    res.status(201).json(response);
  }));

  // 编辑商品
  router.put('/products/:id', wrap(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { category_id, name, price, image_url, specs, is_available, sort_order } = req.body;

    const existing = await db.get<Record<string, unknown>>(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    if (!existing) {
      const response: ApiResponse = { success: false, message: '商品不存在' };
      res.status(404).json(response);
      return;
    }

    const updates: string[] = [];
    const params: (string | number | null)[] = [];

    if (category_id !== undefined) { params.push(category_id); updates.push(`category_id = $${params.length}`); }
    if (name !== undefined) { params.push(name.trim()); updates.push(`name = $${params.length}`); }
    if (price !== undefined) { params.push(price); updates.push(`price = $${params.length}`); }
    if (image_url !== undefined) { params.push(image_url); updates.push(`image_url = $${params.length}`); }
    if (specs !== undefined) { params.push(JSON.stringify(specs)); updates.push(`specs = $${params.length}`); }
    if (is_available !== undefined) { params.push(is_available ? 1 : 0); updates.push(`is_available = $${params.length}`); }
    if (sort_order !== undefined) { params.push(sort_order); updates.push(`sort_order = $${params.length}`); }

    if (updates.length > 0) {
      params.push(id);
      await db.run(`UPDATE products SET ${updates.join(', ')} WHERE id = $${params.length}`, params);
    }

    const response: ApiResponse = { success: true };
    res.json(response);
  }));

  // 删除商品
  router.delete('/products/:id', wrap(async (req: Request, res: Response) => {
    const { id } = req.params;

    const existing = await db.get<Record<string, unknown>>(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    if (!existing) {
      const response: ApiResponse = { success: false, message: '商品不存在' };
      res.status(404).json(response);
      return;
    }

    await db.run('DELETE FROM products WHERE id = $1', [id]);

    const response: ApiResponse = { success: true };
    res.json(response);
  }));

  // ============ 订单管理 ============

  // 获取订单列表
  router.get('/orders', wrap(async (req: Request, res: Response) => {
    const { status } = req.query;
    let orders: Record<string, unknown>[];

    if (status) {
      const statuses = (status as string).split(',');
      const placeholders = statuses.map((_, i) => `$${i + 1}`).join(',');
      orders = await db.all<Record<string, unknown>>(
        `SELECT * FROM orders WHERE status IN (${placeholders}) ORDER BY created_at DESC`,
        statuses
      );
    } else {
      orders = await db.all<Record<string, unknown>>(
        'SELECT * FROM orders ORDER BY created_at DESC LIMIT 100'
      );
    }

    const result = [];
    for (const order of orders) {
      const items = await db.all<Record<string, unknown>>(
        'SELECT * FROM order_items WHERE order_id = $1',
        [order.id]
      );
      result.push({ ...order, items });
    }

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  }));

  // 更新订单状态
  router.put('/orders/:id/status', wrap(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    if (![OrderStatus.PENDING, OrderStatus.COOKING, OrderStatus.DONE].includes(status)) {
      const response: ApiResponse = { success: false, message: '无效的状态值' };
      res.status(400).json(response);
      return;
    }

    const order = await db.get<Record<string, unknown>>(
      'SELECT * FROM orders WHERE id = $1',
      [id]
    );
    if (!order) {
      const response: ApiResponse = { success: false, message: '订单不存在' };
      res.status(404).json(response);
      return;
    }

    if (status === OrderStatus.DONE) {
      await db.run('UPDATE orders SET status = $1, completed_at = CURRENT_TIMESTAMP WHERE id = $2', [status, id]);
    } else {
      await db.run('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    }

    broadcastOrderUpdate(Number(id), status);

    const response: ApiResponse = { success: true, data: { id: Number(id), status } };
    res.json(response);
  }));

  // ============ 系统设置 ============

  // 获取所有设置
  router.get('/settings', wrap(async (_req: Request, res: Response) => {
    const settings = await db.all<Record<string, unknown>>('SELECT * FROM settings');
    const response: ApiResponse = { success: true, data: settings };
    res.json(response);
  }));

  // 更新单个设置
  router.put('/settings/:key', wrap(async (req: Request, res: Response) => {
    const { key } = req.params;
    const { value } = req.body;

    if (value === undefined || value === null) {
      const response: ApiResponse = { success: false, message: '设置值不能为空' };
      res.status(400).json(response);
      return;
    }

    const existing = await db.get<Record<string, unknown>>(
      'SELECT * FROM settings WHERE key = $1',
      [key]
    );
    if (!existing) {
      const response: ApiResponse = { success: false, message: '设置项不存在' };
      res.status(404).json(response);
      return;
    }

    await db.run(
      'UPDATE settings SET value = $1, updated_at = CURRENT_TIMESTAMP WHERE key = $2',
      [String(value), key]
    );

    const response: ApiResponse = { success: true };
    res.json(response);
  }));

  return router;
}
