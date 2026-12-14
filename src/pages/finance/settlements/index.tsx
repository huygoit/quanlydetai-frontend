/**
 * Nhiệm vụ chờ quyết toán — inbox KH-TC (QT_CHO_TC).
 * PKH duyệt QT_CHO_PKH trên tab Quyết toán của Hợp đồng / Nghiệm thu.
 */
import { NHAN_QT, NHAN_TRIEN_KHAI } from '@/constants/module56';
import {
  dsQuyetToanInbox,
  type NhiemVuQuyetToan,
} from '@/services/api/module56';
import { formatVnd } from '@/utils/format';
import {
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { history, useAccess } from '@umijs/max';
import {
  Button,
  Card,
  Input,
  Segmented,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useCallback, useEffect, useMemo, useState } from 'react';

const { Text } = Typography;

const MAU_QT: Record<string, string> = {
  QT_CHO_PKH: 'processing',
  QT_CHO_TC: 'warning',
  QT_BS: 'volcano',
  QT_DONE: 'success',
  QT_DRAFT: 'default',
};

function baoLoi(e: any) {
  return e?.data?.message || e?.message || 'Không tải được danh sách quyết toán';
}

const SettlementsInboxPage: React.FC = () => {
  const access = useAccess();
  const isTc = !!(access.canBudgetConfirm || access.canConfirmOutlineBudget);

  const [status, setStatus] = useState<string>('QT_CHO_TC');
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<NhiemVuQuyetToan[]>([]);
  const [loading, setLoading] = useState(false);

  const tabOptions = useMemo(
    () => [
      { label: 'Chờ KH-TC', value: 'QT_CHO_TC' },
      { label: 'Cần bổ sung', value: 'QT_BS' },
      { label: 'Đã quyết toán', value: 'QT_DONE' },
      { label: 'Tất cả', value: 'ALL' },
    ],
    [],
  );

  const taiDanhSach = useCallback(async (st: string) => {
    setLoading(true);
    try {
      const res = await dsQuyetToanInbox(st);
      setRows(res.data || []);
    } catch (e: any) {
      message.error(baoLoi(e));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void taiDanhSach(status);
  }, [status, taiDanhSach]);

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const hay = [r.outlineCode, r.outlineTitle, r.ownerName, r.contractNo]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rows, keyword]);

  const columns: ColumnsType<NhiemVuQuyetToan> = [
    {
      title: 'Nhiệm vụ / Hợp đồng',
      key: 'outline',
      width: 340,
      render: (_, r) => (
        <div>
          <Space size={6} wrap>
            <Text strong>{r.outlineCode || `#${r.projectOutlineId}`}</Text>
            {r.contractNo && <Tag color="blue">{r.contractNo}</Tag>}
          </Space>
          {r.outlineTitle && (
            <div style={{ fontSize: 13, marginTop: 2 }}>{r.outlineTitle}</div>
          )}
          {r.ownerName && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Chủ nhiệm: {r.ownerName}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: 'Triển khai',
      dataIndex: 'executionStatus',
      width: 150,
      render: (v?: string | null) =>
        v ? (
          <Tag color="processing">{NHAN_TRIEN_KHAI[v] || v}</Tag>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: 'Quyết toán',
      dataIndex: 'settlementStatus',
      width: 140,
      render: (v?: string | null) =>
        v ? (
          <Tag color={MAU_QT[v] || 'default'}>{NHAN_QT[v] || v}</Tag>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: 'Số tiền khai',
      dataIndex: 'declaredAmount',
      width: 140,
      align: 'right',
      render: (v?: number) => <Text strong>{formatVnd(v || 0)}</Text>,
    },
    {
      title: 'Cập nhật',
      dataIndex: 'updatedAt',
      width: 115,
      render: (v?: string | null) =>
        v ? dayjs(v).format('DD/MM/YYYY') : <Text type="secondary">—</Text>,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, r) => {
        const canXuLy = isTc && r.settlementStatus === 'QT_CHO_TC';
        const href = r.contractId
          ? `/projects/nghiem-thu-thanh-ly/${r.contractId}?tab=quyettoan`
          : `/projects/execution/${r.projectOutlineId}?tab=quyettoan`;
        return (
          <Button
            size="small"
            type={canXuLy ? 'primary' : 'default'}
            icon={<EyeOutlined />}
            onClick={() => history.push(href)}
          >
            {canXuLy ? 'Xử lý' : 'Xem'}
          </Button>
        );
      },
    },
  ];

  return (
    <PageContainer header={{ title: 'Nhiệm vụ chờ quyết toán', breadcrumb: {} }}>
      <Card styles={{ body: { padding: 16 } }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <Segmented
            value={status}
            options={tabOptions}
            onChange={(v) => setStatus(String(v))}
          />
          <Space wrap>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã, tên nhiệm vụ, chủ nhiệm, số HĐ..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ width: 280 }}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => void taiDanhSach(status)}
              loading={loading}
              title="Làm mới"
            />
          </Space>
        </div>

        <div style={{ marginBottom: 10, color: '#475569', fontSize: 13 }}>
          Tổng số: <Text strong>{filteredRows.length}</Text> nhiệm vụ
        </div>

        <Table<NhiemVuQuyetToan>
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={filteredRows}
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          locale={{ emptyText: 'Không có nhiệm vụ chờ quyết toán' }}
        />
      </Card>
    </PageContainer>
  );
};

export default SettlementsInboxPage;
