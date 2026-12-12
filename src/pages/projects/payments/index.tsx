/**
 * Menu Danh sách tạm ứng — Phòng Khoa học (YCKT_PKH) và Kế toán KH-TC (YCKT_TC).
 */
import { NHAN_LOAI_CHI, NHAN_YCKT, nhanMuc } from '@/constants/module56';
import { dsPhieuChiInbox, type PhieuChi } from '@/services/api/module56';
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

const MAU_TRANG_THAI: Record<string, string> = {
  YCKT_PKH: 'processing',
  YCKT_TC: 'warning',
  YCKT_BS: 'volcano',
  YCKT_DONE: 'success',
  YCKT_TU_CHOI: 'error',
};

function baoLoi(e: any) {
  return e?.data?.message || e?.message || 'Không tải được danh sách tạm ứng';
}

const PaymentsInboxPage: React.FC = () => {
  const access = useAccess();
  const isPkh = !!access.canContractManage;
  const isTc = !!(access.canBudgetConfirm || access.canConfirmOutlineBudget);

  // Mặc định lọc đúng trạng thái cần xử lý theo vai trò
  const defaultStatus = isPkh ? 'YCKT_PKH' : 'YCKT_TC';
  const [status, setStatus] = useState<string>(defaultStatus);
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<PhieuChi[]>([]);
  const [loading, setLoading] = useState(false);

  const tabOptions = useMemo(() => {
    if (isPkh) {
      return [
        { label: 'Chờ PKH', value: 'YCKT_PKH' },
        { label: 'Chờ KH-TC', value: 'YCKT_TC' },
        { label: 'Đã thanh toán', value: 'YCKT_DONE' },
        { label: 'Cần bổ sung', value: 'YCKT_BS' },
        { label: 'Từ chối', value: 'YCKT_TU_CHOI' },
        { label: 'Tất cả', value: 'ALL' },
      ];
    }
    return [
      { label: 'Chờ KH-TC', value: 'YCKT_TC' },
      { label: 'Đã thanh toán', value: 'YCKT_DONE' },
      { label: 'Từ chối', value: 'YCKT_TU_CHOI' },
      { label: 'Tất cả', value: 'ALL' },
    ];
  }, [isPkh]);

  const taiDanhSach = useCallback(async (st: string) => {
    setLoading(true);
    try {
      const res = await dsPhieuChiInbox(st);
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
      const hay = [
        r.outlineCode,
        r.outlineTitle,
        r.ownerName,
        r.contractNo,
        r.voucherNo,
        r.detail,
        nhanMuc(r.lineCode),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rows, keyword]);

  const tongTien = useMemo(
    () => filteredRows.reduce((s, r) => s + Number(r.amount || 0), 0),
    [filteredRows],
  );

  const columns: ColumnsType<PhieuChi> = [
    {
      title: 'Nhiệm vụ / Hợp đồng',
      key: 'outline',
      width: 320,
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
      title: 'Loại',
      dataIndex: 'kind',
      width: 115,
      render: (v: string) => (
        <Tag color={v === 'TAM_UNG' ? 'cyan' : 'geekblue'}>
          {NHAN_LOAI_CHI[v] || v}
        </Tag>
      ),
    },
    {
      title: 'Khoản chi',
      dataIndex: 'lineCode',
      width: 180,
      render: (v: string) => nhanMuc(v),
    },
    {
      title: 'Số tiền',
      dataIndex: 'amount',
      width: 145,
      align: 'right',
      render: (v: number, r) => (
        <div>
          <Text strong>{formatVnd(v || 0)}</Text>
          {r.overBudget && (
            <div>
              <Tag color="red" style={{ marginTop: 2 }}>
                Vượt hạn mức
              </Tag>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 130,
      render: (v: string) => (
        <Tag color={MAU_TRANG_THAI[v] || 'default'}>
          {NHAN_YCKT[v] || v}
        </Tag>
      ),
    },
    {
      title: 'Chứng từ',
      key: 'voucher',
      width: 150,
      render: (_, r) =>
        r.voucherNo ? (
          <div>
            <Text strong>{r.voucherNo}</Text>
            {r.voucherDate && (
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {dayjs(r.voucherDate).format('DD/MM/YYYY')}
              </div>
            )}
          </div>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: 'Ngày lập',
      dataIndex: 'createdAt',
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
        const canXuLy =
          (isPkh && r.status === 'YCKT_PKH') ||
          (isTc && r.status === 'YCKT_TC');
        return (
          <Button
            size="small"
            type={canXuLy ? 'primary' : 'default'}
            icon={<EyeOutlined />}
            onClick={() =>
              history.push(`/projects/payments/${r.id}`, {
                from: '/projects/payments',
              })
            }
          >
            {canXuLy ? 'Xử lý' : 'Xem'}
          </Button>
        );
      },
    },
  ];

  return (
    <PageContainer header={{ title: 'Danh sách yêu cầu tạm ứng', breadcrumb: {} }}>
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
              placeholder="Tìm mã, tên nhiệm vụ, chủ nhiệm, số CT..."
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
          Tổng số: <Text strong>{filteredRows.length}</Text> hồ sơ — Tổng số tiền:{' '}
          <Text strong>{formatVnd(tongTien)}</Text>
        </div>

        <Table<PhieuChi>
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={filteredRows}
          scroll={{ x: 1180 }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          locale={{ emptyText: 'Không có hồ sơ tạm ứng nào' }}
        />
      </Card>
    </PageContainer>
  );
};

export default PaymentsInboxPage;
