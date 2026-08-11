import { useState, useEffect } from 'react';
import { Table, Button, Space, Input, Select, Tag, message, Popconfirm, Drawer } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getProducts, updateProduct, deleteProduct, createProduct, getCategories } from '../services/api';
import ProductForm from '../components/ProductForm';

interface ProductItem {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  price: number;
  image_url: string;
  specs: { name: string; options: string[] }[] | null;
  is_available: boolean;
  sort_order: number;
}

export default function ProductPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState<number | undefined>();
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [products, cats] = await Promise.all([
        getProducts({ keyword: keyword || undefined, category_id: filterCategoryId }),
        getCategories()
      ]);
      setData(products);
      setCategories(cats);
    } catch {
      message.error(t('common.loading'));
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleToggleStatus = async (record: ProductItem) => {
    try {
      await updateProduct(record.id, { is_available: !record.is_available });
      message.success(record.is_available ? t('admin.product.offline') : t('admin.product.online'));
      loadData();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteProduct(id);
      message.success(t('common.delete'));
      loadData();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      if (editingItem) {
        await updateProduct(editingItem.id, values);
        message.success(t('common.confirm'));
      } else {
        await createProduct(values as Parameters<typeof createProduct>[0]);
        message.success(t('common.confirm'));
      }
      setDrawerOpen(false);
      setEditingItem(null);
      loadData();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: t('admin.product.image'),
      dataIndex: 'image_url',
      width: 80,
      render: (url: string) => (
        <img src={url || 'https://placehold.co/48x48/262A33/FF6B2B?text=N/A'} className="w-12 h-12 rounded-lg object-cover" alt="" />
      ),
    },
    { title: t('admin.product.name'), dataIndex: 'name', width: 180 },
    {
      title: t('admin.product.category'),
      dataIndex: 'category_name',
      width: 120,
      render: (v: string) => <Tag>{v || '-'}</Tag>,
    },
    {
      title: t('admin.product.price'),
      dataIndex: 'price',
      width: 100,
      render: (v: number) => <span className="text-[#FF6B2B] font-bold">¥{v.toFixed(2)}</span>,
    },
    {
      title: t('admin.product.status'),
      dataIndex: 'is_available',
      width: 100,
      render: (v: boolean) => (
        <Tag color={v ? 'green' : 'red'}>{v ? t('admin.product.online') : t('admin.product.offline')}</Tag>
      ),
    },
    {
      title: t('admin.product.operation'),
      width: 240,
      render: (_: unknown, record: ProductItem) => (
        <Space size="small">
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => { setEditingItem(record); setDrawerOpen(true); }}
            style={{ color: '#4A90D9' }}
          >
            {t('admin.product.editBtn')}
          </Button>
          <Button
            type="link"
            onClick={() => handleToggleStatus(record)}
            style={{ color: record.is_available ? '#FAAD14' : '#52C41A' }}
          >
            {record.is_available ? t('admin.product.toggleOff') : t('admin.product.toggleOn')}
          </Button>
          <Popconfirm title={t('admin.product.deleteConfirm')} onConfirm={() => handleDelete(record.id)} okText={t('common.confirm')} cancelText={t('common.cancel')}>
            <Button type="link" danger icon={<DeleteOutlined />}>{t('admin.product.delete')}</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* 搜索栏 */}
      <div className="mb-4 flex items-center gap-3">
        <Input
          placeholder={t('admin.product.name') + '...'}
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          onPressEnter={loadData}
          style={{ width: 260 }}
          allowClear
        />
        <Select
          placeholder={t('admin.product.allCategories')}
          value={filterCategoryId}
          onChange={v => setFilterCategoryId(v)}
          allowClear
          style={{ width: 160 }}
          options={categories.map(c => ({ value: c.id, label: c.name }))}
        />
        <Button type="primary" onClick={loadData}>{t('common.search')}</Button>
        <div className="flex-1" />
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => { setEditingItem(null); setDrawerOpen(true); }}
        >
          {t('admin.product.add')}
        </Button>
      </div>

      {/* 表格 */}
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 15, showTotal: total => `${t('admin.product.totalItems', { count: total })}` }}
        locale={{ emptyText: t('admin.product.noData') }}
      />

      {/* 抽屉表单 */}
      <Drawer
        title={editingItem ? t('admin.product.edit') : t('admin.product.add')}
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setEditingItem(null); }}
        width={520}
        destroyOnClose
        styles={{ body: { paddingBottom: 80 } }}
      >
        <ProductForm
          initialValues={editingItem ? { ...editingItem, specs: editingItem.specs || [] } : undefined}
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={() => { setDrawerOpen(false); setEditingItem(null); }}
        />
      </Drawer>
    </div>
  );
}
