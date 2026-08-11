import { Form, Input, InputNumber, Select, Button } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

interface Props {
  initialValues?: {
    id?: number;
    category_id?: number;
    name?: string;
    price?: number;
    image_url?: string;
    specs?: { name: string; options: string[] }[];
    sort_order?: number;
  };
  categories: { id: number; name: string }[];
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}

export default function ProductForm({ initialValues, categories, onSubmit, onCancel }: Props) {
  const { t } = useTranslation();
  const [form] = Form.useForm();

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      onSubmit(values);
      form.resetFields();
    } catch {}
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialValues ? {
        category_id: initialValues.category_id,
        name: initialValues.name,
        price: initialValues.price,
        image_url: initialValues.image_url,
        specs: initialValues.specs || [],
        sort_order: initialValues.sort_order || 0,
      } : { sort_order: 0, specs: [] }}
    >
      <Form.Item name="category_id" label={t('admin.product.form.category')} rules={[{ required: true, message: t('admin.product.form.categoryRequired') }]}>
        <Select placeholder={t('admin.product.form.categoryPlaceholder')} options={categories.map(c => ({ value: c.id, label: c.name }))} />
      </Form.Item>

      <Form.Item name="name" label={t('admin.product.form.name')} rules={[{ required: true, message: t('admin.product.form.nameRequired') }]}>
        <Input placeholder={t('admin.product.form.namePlaceholder')} />
      </Form.Item>

      <Form.Item name="price" label={t('admin.product.form.price')} rules={[{ required: true, message: t('admin.product.form.priceRequired') }]}>
        <InputNumber min={0.01} step={0.01} precision={2} prefix="¥" style={{ width: '100%' }} placeholder={t('admin.product.form.pricePlaceholder')} />
      </Form.Item>

      <Form.Item name="image_url" label={t('admin.product.form.imageUrl')}>
        <Input placeholder={t('admin.product.form.imagePlaceholder')} />
      </Form.Item>

      <Form.Item name="sort_order" label={t('admin.product.form.sortOrder')}>
        <InputNumber min={0} style={{ width: '100%' }} />
      </Form.Item>

      {/* 规格配置 */}
      <Form.List name="specs">
        {(fields, { add, remove }) => (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-white/60 text-sm">{t('admin.product.form.specLabel')}</span>
              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => add({ name: '', options: [''] })}
              >
                {t('admin.product.form.addSpec')}
              </Button>
            </div>
            {fields.map(({ key, name, ...rest }) => (
              <div key={key} className="bg-white/5 rounded-lg p-3 mb-3">
                <div className="flex items-start gap-2">
                  <Form.Item
                    {...rest}
                    name={[name, 'name']}
                    label={t('admin.product.form.specName')}
                    rules={[{ required: true, message: t('admin.product.form.specNameRequired') }]}
                    className="flex-1 mb-0"
                  >
                    <Input placeholder={t('admin.product.form.specNamePlaceholder')} />
                  </Form.Item>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => remove(name)}
                    className="mt-6"
                  />
                </div>
                <Form.List name={[name, 'options']}>
                  {(optFields, optActions) => (
                    <div className="ml-2">
                      {optFields.map((optField) => (
                        <div key={optField.key} className="flex items-center gap-2 mb-1">
                          <Form.Item
                            {...optField}
                            validateTrigger={['onChange', 'onBlur']}
                            rules={[{ required: true, message: t('admin.product.form.optionRequired') }]}
                            className="flex-1 mb-0"
                          >
                            <Input placeholder={t('admin.product.form.optionPlaceholder')} size="small" />
                          </Form.Item>
                          {optFields.length > 1 && (
                            <DeleteOutlined
                              className="text-white/30 hover:text-red-400 cursor-pointer text-sm"
                              onClick={() => optActions.remove(optField.name)}
                            />
                          )}
                        </div>
                      ))}
                      <Button
                        type="link"
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => optActions.add('')}
                        style={{ color: '#FF6B2B' }}
                      >
                        {t('admin.product.form.addOption')}
                      </Button>
                    </div>
                  )}
                </Form.List>
              </div>
            ))}
          </>
        )}
      </Form.List>

      {/* 底部按钮 */}
      <div className="flex gap-3 justify-end mt-6">
        <Button onClick={() => { onCancel(); form.resetFields(); }}>{t('admin.product.form.cancel')}</Button>
        <Button type="primary" onClick={handleSubmit}>
          {initialValues ? t('admin.product.form.saveUpdate') : t('admin.product.form.create')}
        </Button>
      </div>
    </Form>
  );
}
