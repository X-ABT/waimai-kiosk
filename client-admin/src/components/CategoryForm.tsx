import { Modal, Form, Input, InputNumber } from 'antd';
import { useTranslation } from 'react-i18next';

interface Props {
  open: boolean;
  initialValues?: { name: string; sort_order: number };
  onSubmit: (values: { name: string; sort_order: number }) => void;
  onCancel: () => void;
  title: string;
}

export default function CategoryForm({ open, initialValues, onSubmit, onCancel, title }: Props) {
  const { t } = useTranslation();
  const [form] = Form.useForm();

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onSubmit(values);
      form.resetFields();
    } catch {}
  };

  return (
    <Modal
      title={title}
      open={open}
      onOk={handleOk}
      onCancel={() => { onCancel(); form.resetFields(); }}
      okText={t('common.confirm')}
      cancelText={t('common.cancel')}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues || { name: '', sort_order: 0 }}
      >
        <Form.Item
          name="name"
          label={t('admin.category.name')}
          rules={[{ required: true, message: t('admin.category.nameRequired') }]}
        >
          <Input placeholder={t('admin.category.namePlaceholder')} />
        </Form.Item>
        <Form.Item
          name="sort_order"
          label={t('admin.category.sortOrderLabel')}
        >
          <InputNumber min={0} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
