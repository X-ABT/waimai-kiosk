import { useEffect, useState } from 'react';
import { Card, Form, InputNumber, Button, message, Spin } from 'antd';
import { DollarOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getSettings, updateSetting } from '../services/api';
import type { Setting } from '../../../shared/types';

export default function SettingsPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setLoading(true);
    getSettings()
      .then((settings) => {
        const fee = settings.find((s: Setting) => s.key === 'packaging_fee');
        if (fee) {
          form.setFieldsValue({ packaging_fee: parseFloat(fee.value) || 0 });
        }
      })
      .catch(() => {
        message.error(t('admin.settings.loadFailed'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [form, t]);

  const handleSave = async (values: { packaging_fee: number }) => {
    setSaving(true);
    try {
      await updateSetting('packaging_fee', String(values.packaging_fee));
      message.success(t('admin.settings.saveSuccess'));
    } catch {
      message.error(t('admin.settings.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 24, color: '#fff' }}>
        {t('admin.settings.title')}
      </h2>

      <Spin spinning={loading}>
        <Card
          title={
            <span style={{ fontSize: 16, fontWeight: 500 }}>
              <DollarOutlined style={{ marginRight: 8, color: '#fa8c16' }} />
              {t('admin.settings.packagingFee')}
            </span>
          }
          style={{ marginBottom: 16 }}
        >
          <Form
            form={form}
            layout="horizontal"
            labelCol={{ span: 6 }}
            wrapperCol={{ span: 12 }}
            onFinish={handleSave}
            initialValues={{ packaging_fee: 2.0 }}
          >
            <Form.Item
              label={t('admin.settings.packagingFeeLabel')}
              name="packaging_fee"
              rules={[
                { required: true, message: t('admin.settings.packagingFeeRequired') },
                { type: 'number', min: 0, message: t('admin.settings.packagingFeeInvalid') },
              ]}
              extra={t('admin.settings.packagingFeeExtra')}
            >
              <InputNumber
                style={{ width: 200 }}
                min={0}
                precision={2}
                addonAfter={t('common.yuan')}
                size="large"
              />
            </Form.Item>

            <Form.Item wrapperCol={{ offset: 6, span: 12 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={saving}
                size="large"
              >
                {t('admin.settings.saveSettings')}
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </Spin>
    </div>
  );
}
