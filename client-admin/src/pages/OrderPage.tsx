import { useEffect, useState, useCallback } from 'react';
import { Table, Tag, Button, Popconfirm, message, Select, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import { getOrders, updateOrderStatus } from '../services/orderApi';
import type { Order, OrderItem } from '../../../shared/types';
import { OrderStatus } from '../../../shared/types';

export default function OrderPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');

  const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
    [OrderStatus.PENDING]: { label: t('admin.order.statusPending'), color: 'orange' },
    [OrderStatus.COOKING]: { label: t('admin.order.statusPreparing'), color: 'blue' },
    [OrderStatus.DONE]: { label: t('admin.order.statusCompleted'), color: 'green' },
  };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getOrders(statusFilter || undefined);
      setOrders(data);
    } catch {
      message.error(t('common.loading'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, t]);

  useEffect(() => {
    loadOrders();
    const timer = setInterval(loadOrders, 15000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      message.success(t('common.confirm'));
      loadOrders();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const columns: ColumnsType<Order> = [
    {
      title: t('admin.order.orderNo'),
      dataIndex: 'order_no',
      key: 'order_no',
      width: 120,
      render: (no: string) => <span className="font-bold text-[#FF6B2B]">{no}</span>,
    },
    {
      title: t('admin.order.items'),
      key: 'items',
      width: 300,
      render: (_, record) => (
        <ul className="list-none p-0 m-0">
          {record.items.map((item: OrderItem, idx: number) => (
            <li key={idx} className="text-white/70 text-sm py-0.5">
              {item.product_name} × {item.quantity}
              {item.spec && <span className="text-white/40 ml-1">({item.spec})</span>}
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: t('admin.order.amount'),
      dataIndex: 'total_price',
      key: 'total_price',
      width: 120,
      render: (price: number, record: Order) => (
        <div>
          <div className="text-[#FF6B2B] font-bold">¥{price.toFixed(2)}</div>
          {record.dine_type === 'takeaway' && record.packaging_fee > 0 && (
            <div className="text-white/30 text-xs">{t('checkout.packagingFee')} ¥{record.packaging_fee.toFixed(2)}</div>
          )}
        </div>
      ),
    },
    {
      title: t('admin.order.dineOption'),
      key: 'dine_type',
      width: 90,
      render: (_: unknown, record: Order) => (
        <Tag color={record.dine_type === 'takeaway' ? 'orange' : 'blue'}>
          {record.dine_type === 'takeaway' ? t('admin.order.takeaway') : t('admin.order.dineIn')}
        </Tag>
      ),
    },
    {
      title: t('admin.order.status'),
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => {
        const cfg = STATUS_CONFIG[status] || { label: status, color: 'default' };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: t('admin.order.operation'),
      key: 'action',
      width: 220,
      render: (_, record) => {
        const actions: { label: string; status: string; color: string }[] = [];
        if (record.status === OrderStatus.PENDING) {
          actions.push({ label: t('admin.order.statusPreparing'), status: OrderStatus.COOKING, color: 'blue' });
        }
        if (record.status === OrderStatus.COOKING) {
          actions.push({ label: t('admin.order.statusCompleted'), status: OrderStatus.DONE, color: 'green' });
        }
        if (actions.length === 0) return <span className="text-white/30">{t('admin.order.statusCompleted')}</span>;

        return (
          <Space>
            {actions.map((action) => (
              <Popconfirm
                key={action.status}
                title={t('kitchen.confirmAction', { action: action.label })}
                onConfirm={() => handleStatusChange(record.id, action.status)}
                okText={t('common.confirm')}
                cancelText={t('common.cancel')}
              >
                <Button size="small" type="primary" ghost>
                  {action.label}
                </Button>
              </Popconfirm>
            ))}
          </Space>
        );
      },
    },
    {
      title: t('admin.order.orderTime'),
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (ts: string) => new Date(ts).toLocaleString(),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Space>
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            placeholder={t('admin.order.status')}
            allowClear
            style={{ width: 140 }}
            options={[
              { value: '', label: t('admin.order.allOrders') },
              { value: OrderStatus.PENDING, label: t('admin.order.statusPending') },
              { value: OrderStatus.COOKING, label: t('admin.order.statusPreparing') },
              { value: OrderStatus.DONE, label: t('admin.order.statusCompleted') },
            ]}
          />
        </Space>
        <Button icon={<ReloadOutlined />} onClick={loadOrders} loading={loading}>
          {t('kitchen.refresh')}
        </Button>
      </div>
      <Table
        columns={columns}
        dataSource={orders}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20, showTotal: (total) => t('admin.order.totalItems', { count: total }) }}
        className="order-table"
      />
    </div>
  );
}
