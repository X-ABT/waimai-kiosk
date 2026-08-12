import { Router, Request, Response, NextFunction } from 'express';
import type { Db } from '../db/pool';
import { ApiResponse, CreateOrderRequest, Order, OrderStatus } from '../../../shared/types';
import { broadcastNewOrder, broadcastOrderUpdate } from '../socket/orderSocket';

/** 包装异步 handler, 让异常自动进入全局错误处理中间件 */
const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

export function createOrderRoutes(db: Db): Router {
  const router = Router();

  // 生成取餐号（pg 的 COUNT 返回 string, 必须 Number() 转换）
  async function generateOrderNo(): Promise<string> {
    const today = new Date();
    const dateStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
    const row = await db.get<{ count: number }>(
      'SELECT COUNT(*) as count FROM orders WHERE order_no LIKE $1',
      [`${dateStr}%`]
    );
    const seq = String(Number(row?.count ?? 0) + 1).padStart(3, '0');
    return `${dateStr}${seq}`;
  }

  // 创建订单
  router.post('/', wrap(async (req: Request, res: Response) => {
    const body = req.body as CreateOrderRequest;

    if (!body.items || body.items.length === 0) {
      const response: ApiResponse = { success: false, message: '订单不能为空' };
      res.status(400).json(response);
      return;
    }

    const dineType = body.dine_type || 'dine_in';

    // 打包费：优先使用前端传入值，否则从 settings 读取
    let packagingFee = body.packaging_fee ?? 0;
    if (dineType === 'takeaway' && packagingFee === 0) {
      const setting = await db.get<{ value: string }>(
        "SELECT value FROM settings WHERE key = 'packaging_fee'"
      );
      if (setting) {
        packagingFee = parseFloat(setting.value) || 0;
      }
    } else if (dineType === 'dine_in') {
      packagingFee = 0;
    }

    const orderNo = await generateOrderNo();

    // 事务：订单 + 订单明细 原子写入
    const orderId = await db.transaction(async (tx) => {
      const result = await tx.run(
        'INSERT INTO orders (order_no, total_price, dine_type, packaging_fee, status) VALUES ($1, $2, $3, $4, $5)',
        [orderNo, body.total_price, dineType, packagingFee, OrderStatus.PENDING]
      );
      const newOrderId = result.lastInsertRowid;

      for (const item of body.items) {
        await tx.run(
          'INSERT INTO order_items (order_id, product_id, product_name, spec, price, quantity) VALUES ($1, $2, $3, $4, $5, $6)',
          [newOrderId, item.product_id, item.product_name, item.spec, item.price, item.quantity]
        );
      }

      return newOrderId;
    });

    const order = await db.get<Record<string, unknown>>(
      'SELECT * FROM orders WHERE id = $1',
      [orderId]
    ) as Record<string, unknown>;
    const items = await db.all<Record<string, unknown>>(
      'SELECT * FROM order_items WHERE order_id = $1',
      [orderId]
    );

    const fullOrder: Order = {
      id: order.id as number,
      order_no: order.order_no as string,
      total_price: order.total_price as number,
      dine_type: (order.dine_type || 'dine_in') as Order['dine_type'],
      packaging_fee: (order.packaging_fee || 0) as number,
      status: order.status as OrderStatus,
      items: items as unknown as Order['items'],
      created_at: order.created_at as string,
      completed_at: order.completed_at as string | undefined
    };

    console.log(`[订单] 新订单创建: ${orderNo}，${dineType === 'takeaway' ? '打包' : '堂食'}，金额 ¥${body.total_price}${packagingFee > 0 ? `（含打包费 ¥${packagingFee}）` : ''}，共 ${body.items.length} 件商品`);

    // WebSocket 广播新订单
    broadcastNewOrder(fullOrder);

    const response: ApiResponse = { success: true, data: fullOrder };
    res.status(201).json(response);
  }));

  // 获取订单列表
  router.get('/', wrap(async (req: Request, res: Response) => {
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
        'SELECT * FROM orders ORDER BY created_at DESC LIMIT 50'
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

  // 获取单个订单
  router.get('/:id', wrap(async (req: Request, res: Response) => {
    const order = await db.get<Record<string, unknown>>(
      'SELECT * FROM orders WHERE id = $1',
      [req.params.id]
    );

    if (!order) {
      const response: ApiResponse = { success: false, message: '订单不存在' };
      res.status(404).json(response);
      return;
    }

    const items = await db.all<Record<string, unknown>>(
      'SELECT * FROM order_items WHERE order_id = $1',
      [order.id]
    );

    const response: ApiResponse = {
      success: true,
      data: { ...order, items }
    };
    res.json(response);
  }));

  // 更新订单状态
  router.put('/:id/status', wrap(async (req: Request, res: Response) => {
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

    console.log(`[订单] 订单 ${order.order_no} 状态更新: ${order.status} → ${status}`);

    broadcastOrderUpdate(Number(id), status);

    const response: ApiResponse = { success: true, data: { id: Number(id), status } };
    res.json(response);
  }));

  return router;
}
