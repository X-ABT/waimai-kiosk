import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';
import { ApiResponse } from '../../../shared/types';
import { parseProduct } from '../utils/db';
import { broadcastOrderUpdate } from '../socket/orderSocket';
import { OrderStatus } from '../../../shared/types';

export function createAdminRoutes(db: Database.Database): Router {
  const router = Router();

  // ============ 分类管理 ============

  // 获取所有分类（含商品数量）
  router.get('/categories', (_req: Request, res: Response) => {
    const categories = db.prepare(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY c.sort_order ASC
    `).all();

    const response: ApiResponse = { success: true, data: categories };
    res.json(response);
  });

  // 新增分类
  router.post('/categories', (req: Request, res: Response) => {
    const { name, sort_order = 0 } = req.body;

    if (!name || !name.trim()) {
      const response: ApiResponse = { success: false, message: '分类名称不能为空' };
      res.status(400).json(response);
      return;
    }

    const result = db.prepare(
      'INSERT INTO categories (name, sort_order) VALUES (?, ?)'
    ).run(name.trim(), sort_order);

    const response: ApiResponse = { success: true, data: { id: result.lastInsertRowid } };
    res.status(201).json(response);
  });

  // 编辑分类
  router.put('/categories/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, sort_order } = req.body;

    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      const response: ApiResponse = { success: false, message: '分类不存在' };
      res.status(404).json(response);
      return;
    }

    if (name !== undefined) {
      db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name, id);
    }
    if (sort_order !== undefined) {
      db.prepare('UPDATE categories SET sort_order = ? WHERE id = ?').run(sort_order, id);
    }

    const response: ApiResponse = { success: true };
    res.json(response);
  });

  // 删除分类
  router.delete('/categories/:id', (req: Request, res: Response) => {
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      const response: ApiResponse = { success: false, message: '分类不存在' };
      res.status(404).json(response);
      return;
    }

    db.prepare('DELETE FROM categories WHERE id = ?').run(id);

    const response: ApiResponse = { success: true };
    res.json(response);
  });

  // ============ 商品管理 ============

  // 获取商品列表
  router.get('/products', (req: Request, res: Response) => {
    const { keyword, category_id } = req.query;

    let sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (keyword) {
      sql += ' AND p.name LIKE ?';
      params.push(`%${keyword}%`);
    }
    if (category_id) {
      sql += ' AND p.category_id = ?';
      params.push(Number(category_id));
    }

    sql += ' ORDER BY p.sort_order ASC';

    const products = db.prepare(sql).all(...params) as Record<string, unknown>[];

    const result = products.map(parseProduct);

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  });

  // 新增商品
  router.post('/products', (req: Request, res: Response) => {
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

    const result = db.prepare(
      'INSERT INTO products (category_id, name, price, image_url, specs, is_available, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)'
    ).run(category_id || null, name.trim(), price, image_url || null, specsJson, sort_order);

    const response: ApiResponse = { success: true, data: { id: result.lastInsertRowid } };
    res.status(201).json(response);
  });

  // 编辑商品
  router.put('/products/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const { category_id, name, price, image_url, specs, is_available, sort_order } = req.body;

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      const response: ApiResponse = { success: false, message: '商品不存在' };
      res.status(404).json(response);
      return;
    }

    const updates: string[] = [];
    const params: (string | number | null)[] = [];

    if (category_id !== undefined) { updates.push('category_id = ?'); params.push(category_id); }
    if (name !== undefined) { updates.push('name = ?'); params.push(name.trim()); }
    if (price !== undefined) { updates.push('price = ?'); params.push(price); }
    if (image_url !== undefined) { updates.push('image_url = ?'); params.push(image_url); }
    if (specs !== undefined) { updates.push('specs = ?'); params.push(JSON.stringify(specs)); }
    if (is_available !== undefined) { updates.push('is_available = ?'); params.push(is_available ? 1 : 0); }
    if (sort_order !== undefined) { updates.push('sort_order = ?'); params.push(sort_order); }

    if (updates.length > 0) {
      params.push(id);
      db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    }

    const response: ApiResponse = { success: true };
    res.json(response);
  });

  // 删除商品
  router.delete('/products/:id', (req: Request, res: Response) => {
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      const response: ApiResponse = { success: false, message: '商品不存在' };
      res.status(404).json(response);
      return;
    }

    db.prepare('DELETE FROM products WHERE id = ?').run(id);

    const response: ApiResponse = { success: true };
    res.json(response);
  });

  // ============ 订单管理 ============

  // 获取订单列表
  router.get('/orders', (req: Request, res: Response) => {
    const { status } = req.query;
    let orders: Record<string, unknown>[];

    if (status) {
      const statuses = (status as string).split(',');
      const placeholders = statuses.map(() => '?').join(',');
      orders = db.prepare(
        `SELECT * FROM orders WHERE status IN (${placeholders}) ORDER BY created_at DESC`
      ).all(...statuses) as Record<string, unknown>[];
    } else {
      orders = db.prepare(
        'SELECT * FROM orders ORDER BY created_at DESC LIMIT 100'
      ).all() as Record<string, unknown>[];
    }

    const result = orders.map(order => {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
      return { ...order, items };
    });

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  });

  // 更新订单状态
  router.put('/orders/:id/status', (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    if (![OrderStatus.PENDING, OrderStatus.COOKING, OrderStatus.DONE].includes(status)) {
      const response: ApiResponse = { success: false, message: '无效的状态值' };
      res.status(400).json(response);
      return;
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!order) {
      const response: ApiResponse = { success: false, message: '订单不存在' };
      res.status(404).json(response);
      return;
    }

    if (status === OrderStatus.DONE) {
      db.prepare('UPDATE orders SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
    } else {
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    }

    broadcastOrderUpdate(Number(id), status);

    const response: ApiResponse = { success: true, data: { id: Number(id), status } };
    res.json(response);
  });

  // ============ 系统设置 ============

  // 获取所有设置
  router.get('/settings', (_req: Request, res: Response) => {
    const settings = db.prepare('SELECT * FROM settings').all();
    const response: ApiResponse = { success: true, data: settings };
    res.json(response);
  });

  // 更新单个设置
  router.put('/settings/:key', (req: Request, res: Response) => {
    const { key } = req.params;
    const { value } = req.body;

    if (value === undefined || value === null) {
      const response: ApiResponse = { success: false, message: '设置值不能为空' };
      res.status(400).json(response);
      return;
    }

    const existing = db.prepare('SELECT * FROM settings WHERE key = ?').get(key);
    if (!existing) {
      const response: ApiResponse = { success: false, message: '设置项不存在' };
      res.status(404).json(response);
      return;
    }

    db.prepare('UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?').run(String(value), key);

    const response: ApiResponse = { success: true };
    res.json(response);
  });

  return router;
}
