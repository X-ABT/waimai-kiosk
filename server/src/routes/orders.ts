import { Router, Request, Response } from 'express';
import Database from 'better-sqlite3';
import { ApiResponse, CreateOrderRequest, Order, OrderStatus } from '../../../shared/types';
import { broadcastNewOrder, broadcastOrderUpdate } from '../socket/orderSocket';

export function createOrderRoutes(db: Database.Database): Router {
  const router = Router();

  // 生成取餐号
  function generateOrderNo(): string {
    const today = new Date();
    const dateStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
    const count = db.prepare(
      "SELECT COUNT(*) as count FROM orders WHERE order_no LIKE ?"
    ).get(`${dateStr}%`) as { count: number };
    const seq = String(count.count + 1).padStart(3, '0');
    return `${dateStr}${seq}`;
  }

  // 创建订单
  router.post('/', (req: Request, res: Response) => {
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
      const setting = db.prepare("SELECT value FROM settings WHERE key = 'packaging_fee'").get() as { value: string } | undefined;
      if (setting) {
        packagingFee = parseFloat(setting.value) || 0;
      }
    } else if (dineType === 'dine_in') {
      packagingFee = 0;
    }

    const orderNo = generateOrderNo();

    const createOrder = db.transaction(() => {
      const result = db.prepare(
        'INSERT INTO orders (order_no, total_price, dine_type, packaging_fee, status) VALUES (?, ?, ?, ?, ?)'
      ).run(orderNo, body.total_price, dineType, packagingFee, OrderStatus.PENDING);

      const orderId = result.lastInsertRowid as number;

      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, spec, price, quantity) VALUES (?, ?, ?, ?, ?, ?)'
      );

      for (const item of body.items) {
        insertItem.run(orderId, item.product_id, item.product_name, item.spec, item.price, item.quantity);
      }

      return orderId;
    });

    const orderId = createOrder();

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

    const fullOrder: Order = {
      id: order.id as number,
      order_no: order.order_no as string,
      total_price: order.total_price as number,
      dine_type: (order.dine_type || 'dine_in') as Order['dine_type'],
      packaging_fee: (order.packaging_fee || 0) as number,
      status: order.status as OrderStatus,
      items: items as Order['items'],
      created_at: order.created_at as string,
      completed_at: order.completed_at as string | undefined
    };

    console.log(`[订单] 新订单创建: ${orderNo}，${dineType === 'takeaway' ? '打包' : '堂食'}，金额 ¥${body.total_price}${packagingFee > 0 ? `（含打包费 ¥${packagingFee}）` : ''}，共 ${body.items.length} 件商品`);

    // WebSocket 广播新订单
    broadcastNewOrder(fullOrder);

    const response: ApiResponse = { success: true, data: fullOrder };
    res.status(201).json(response);
  });

  // 获取订单列表
  router.get('/', (req: Request, res: Response) => {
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
        'SELECT * FROM orders ORDER BY created_at DESC LIMIT 50'
      ).all() as Record<string, unknown>[];
    }

    const result = orders.map(order => {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
      return {
        ...order,
        items
      };
    });

    const response: ApiResponse = { success: true, data: result };
    res.json(response);
  });

  // 获取单个订单
  router.get('/:id', (req: Request, res: Response) => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;

    if (!order) {
      const response: ApiResponse = { success: false, message: '订单不存在' };
      res.status(404).json(response);
      return;
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

    const response: ApiResponse = {
      success: true,
      data: { ...order, items }
    };
    res.json(response);
  });

  // 更新订单状态
  router.put('/:id/status', (req: Request, res: Response) => {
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

    console.log(`[订单] 订单 ${order.order_no} 状态更新: ${order.status} → ${status}`);

    broadcastOrderUpdate(Number(id), status);

    const response: ApiResponse = { success: true, data: { id: Number(id), status } };
    res.json(response);
  });

  return router;
}
