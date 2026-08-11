import { Server as SocketIOServer, Socket } from 'socket.io';
import { Order } from '../../../shared/types';
import { isAllowedOrigin } from '../config';

let io: SocketIOServer | null = null;

export function initSocket(httpServer: ReturnType<typeof import('http').createServer>): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] 客户端连接: ${socket.id}`);

    socket.on('kitchen-connect', () => {
      console.log(`[Socket] 厨房端已注册: ${socket.id}`);
      socket.join('kitchen');
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] 客户端断开: ${socket.id}`);
    });
  });

  return io;
}

export function broadcastNewOrder(order: Order): void {
  if (io) {
    io.to('kitchen').emit('new-order', order);
    console.log(`[Socket] 广播新订单: ${order.order_no}`);
  }
}

export function broadcastOrderUpdate(orderId: number, status: string): void {
  if (io) {
    io.to('kitchen').emit('order-updated', { id: orderId, status });
    console.log(`[Socket] 广播订单更新: #${orderId} → ${status}`);
  }
}
