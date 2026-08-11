import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Order } from '../../../shared/types';

export function useSocket(onNewOrder: (order: Order) => void, onOrderUpdated: (data: { id: number; status: string }) => void) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10
    });

    socket.on('connect', () => {
      console.log('[Socket] 已连接:', socket.id);
      socket.emit('kitchen-connect');
    });

    socket.on('new-order', (order: Order) => {
      onNewOrder(order);
    });

    socket.on('order-updated', (data: { id: number; status: string }) => {
      onOrderUpdated(data);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] 连接断开');
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [onNewOrder, onOrderUpdated]);

  const reconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.connect();
    }
  }, []);

  return { reconnect };
}
