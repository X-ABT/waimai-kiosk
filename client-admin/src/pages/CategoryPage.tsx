import { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, InputNumber, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../services/api';
import CategoryForm from '../components/CategoryForm';

interface CategoryItem {
  id: number;
  name: string;
  sort_order: number;
  product_count: number;
}

export default function CategoryPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getCategories();
      setData(result);
    } catch {
      message.error(t('common.loading'));
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = async (values: { name: string; sort_order: number }) => {
    try {
      await createCategory(values);
      message.success(t('common.confirm'));
      setModalOpen(false);
      loadData();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const handleEdit = async (values: { name: string; sort_order: number }) => {
    if (!editingItem) return;
    try {
      await updateCategory(editingItem.id, values);
      message.success(t('common.confirm'));
      setModalOpen(false);
      setEditingItem(null);
      loadData();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteCategory(id);
      message.success(t('common.delete'));
      loadData();
    } catch {
      message.error(t('common.loading'));
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: t('admin.category.name'), dataIndex: 'name', width: 200 },
    { title: t('admin.category.productCount'), dataIndex: 'product_count', width: 120, render: (v: number) => <span className="text-[#FF6B2B] font-bold">{v}</span> },
    {
      title: t('admin.category.sortOrder'),
      dataIndex: 'sort_order',
      width: 100,
      render: (_: unknown, record: CategoryItem) => (
        <InputNumber
          size="small"
          value={record.sort_order}
          min={0}
          onChange={(val) => {
            if (val !== null) {
              updateCategory(record.id, { sort_order: val }).then(loadData);
            }
          }}
          style={{ width: 70 }}
        />
      ),
    },
    {
      title: t('admin.category.operation'),
      width: 180,
      render: (_: unknown, record: CategoryItem) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => { setEditingItem(record); setModalOpen(true); }}
            style={{ color: '#4A90D9' }}
          >
            {t('admin.category.edit')}
          </Button>
          <Popconfirm title={t('admin.category.deleteConfirm')} onConfirm={() => handleDelete(record.id)} okText={t('common.confirm')} cancelText={t('common.cancel')}>
            <Button type="link" danger icon={<DeleteOutlined />}>{t('admin.category.delete')}</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex justify-between items-center">
        <div className="text-white/40 text-sm">{t('admin.category.title')}</div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => { setEditingItem(null); setModalOpen(true); }}
        >
          {t('admin.category.add')}
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={false}
        locale={{ emptyText: t('admin.category.noData') }}
      />

      <CategoryForm
        open={modalOpen}
        initialValues={editingItem ? { name: editingItem.name, sort_order: editingItem.sort_order } : undefined}
        onSubmit={editingItem ? handleEdit : handleCreate}
        onCancel={() => { setModalOpen(false); setEditingItem(null); }}
        title={editingItem ? t('admin.category.editTitle') : t('admin.category.addTitle')}
      />
    </div>
  );
}
