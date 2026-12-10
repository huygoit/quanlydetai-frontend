/**
 * Nhật ký hệ thống (Audit Log) — màn hình truy vết chỉ đọc cho quản trị viên.
 */
import { PageContainer, ProTable } from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  Alert,
  Button,
  Descriptions,
  Drawer,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import { DownloadOutlined, EyeOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useMemo, useRef, useState } from 'react';
import {
  queryAuditLogs,
  type AuditLogItem,
  type QueryAuditLogsParams,
} from '@/services/api/auditLogs';
import { formatDateTime } from '@/utils/datetime';

const { Text } = Typography;

function mauHanhDong(action: string): string {
  const a = (action || '').toUpperCase();
  if (a.includes('DELETE') || a.includes('REJECT') || a.includes('REMOVE')) return 'red';
  if (a.includes('CREATE') || a.includes('APPROVE') || a.includes('IMPORT')) return 'green';
  if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('SUBMIT')) return 'orange';
  if (a.includes('LOGIN') || a.includes('LOGOUT') || a.includes('AUTH')) return 'blue';
  return 'default';
}

function dinhDangGiaTri(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

type DiffRow = {
  field: string;
  oldVal: string;
  newVal: string;
  changed: boolean;
};

/** Xây dựng bảng so sánh từng trường giữa oldData và newData */
function taoBangSoSanh(
  oldData: Record<string, unknown> | null,
  newData: Record<string, unknown> | null,
): DiffRow[] {
  const oldObj = oldData && typeof oldData === 'object' ? oldData : {};
  const newObj = newData && typeof newData === 'object' ? newData : {};
  const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));
  return keys.map((field) => {
    const o = dinhDangGiaTri(oldObj[field]);
    const n = dinhDangGiaTri(newObj[field]);
    return {
      field,
      oldVal: o,
      newVal: n,
      changed: o !== n,
    };
  });
}

function xuatCsvNhatKy(rows: AuditLogItem[]) {
  if (!rows.length) {
    message.warning('Không có dữ liệu để xuất.');
    return;
  }
  const escapeCsv = (v: unknown) => {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ['ID', 'Thời gian', 'Người thực hiện', 'Hành động', 'Đối tượng', 'Mã đối tượng', 'IP'];
  const lines = [
    header.map(escapeCsv).join(','),
    ...rows.map((r) =>
      [
        r.id,
        formatDateTime(r.createdAt),
        r.userName,
        r.action,
        r.entityType,
        r.entityId || '',
        r.ipAddress,
      ]
        .map(escapeCsv)
        .join(','),
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nhat-ky-he-thong-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

const AdminAuditLogPage: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [actionOpts, setActionOpts] = useState<string[]>([]);
  const [entityOpts, setEntityOpts] = useState<string[]>([]);
  const [currentRows, setCurrentRows] = useState<AuditLogItem[]>([]);
  const [selected, setSelected] = useState<AuditLogItem | null>(null);

  const diffRows = useMemo(
    () => (selected ? taoBangSoSanh(selected.oldData, selected.newData) : []),
    [selected],
  );

  const columns: ProColumns<AuditLogItem>[] = [
    {
      title: 'Từ khóa',
      dataIndex: 'keyword',
      hideInTable: true,
      fieldProps: { placeholder: 'Người dùng, hành động, đối tượng, ID, IP...' },
    },
    {
      title: 'Khoảng thời gian',
      dataIndex: 'dateRange',
      valueType: 'dateRange',
      hideInTable: true,
    },
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      width: 170,
      search: false,
      render: (_, r) => (
        <span style={{ whiteSpace: 'nowrap' }}>{formatDateTime(r.createdAt)}</span>
      ),
    },
    {
      title: 'Người thực hiện',
      dataIndex: 'userName',
      width: 210,
      ellipsis: true,
      search: false,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.userName}</Text>
          {r.userId != null && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              ID: {r.userId}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Hành động',
      dataIndex: 'action',
      width: 150,
      valueType: 'select',
      fieldProps: {
        showSearch: true,
        allowClear: true,
        placeholder: 'Tất cả hành động',
        options: actionOpts.map((a) => ({ label: a, value: a })),
      },
      render: (_, r) => <Tag color={mauHanhDong(r.action)}>{r.action}</Tag>,
    },
    {
      title: 'Đối tượng',
      dataIndex: 'entityType',
      width: 190,
      valueType: 'select',
      fieldProps: {
        showSearch: true,
        allowClear: true,
        placeholder: 'Tất cả đối tượng',
        options: entityOpts.map((e) => ({ label: e, value: e })),
      },
      render: (_, r) => (
        <Space size={4} wrap>
          <Tag>{r.entityType}</Tag>
          {r.entityId && <Text type="secondary">#{r.entityId}</Text>}
        </Space>
      ),
    },
    {
      title: 'Địa chỉ IP',
      dataIndex: 'ipAddress',
      width: 140,
      search: false,
      render: (_, r) => <Text code>{r.ipAddress || '—'}</Text>,
    },
    {
      title: 'Thao tác',
      valueType: 'option',
      width: 110,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => setSelected(record)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <PageContainer title="Nhật ký hệ thống (Audit Log)">
      <Alert
        type="info"
        showIcon
        icon={<SafetyCertificateOutlined />}
        style={{ marginBottom: 16 }}
        message="Nhật ký truy vết chỉ đọc (Read-only)"
        description="Hệ thống tự động ghi nhận các thao tác đăng nhập, tạo, sửa, xóa, duyệt dữ liệu (đã ẩn mật khẩu và thông tin nhạy cảm). Nhật ký không thể chỉnh sửa hoặc xóa."
      />

      <ProTable<AuditLogItem>
        headerTitle="Danh sách nhật ký hoạt động"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        toolBarRender={() => [
          <Button
            key="export"
            icon={<DownloadOutlined />}
            onClick={() => xuatCsvNhatKy(currentRows)}
          >
            Xuất CSV trang hiện tại
          </Button>,
        ]}
        request={async (params) => {
          const { current, pageSize, keyword, action, entityType, dateRange } = params as any;
          const query: QueryAuditLogsParams = {
            page: current || 1,
            perPage: pageSize || 20,
            keyword: typeof keyword === 'string' && keyword.trim() ? keyword.trim() : undefined,
            action: action || undefined,
            entityType: entityType || undefined,
            startDate: Array.isArray(dateRange) && dateRange[0] ? String(dateRange[0]) : undefined,
            endDate: Array.isArray(dateRange) && dateRange[1] ? String(dateRange[1]) : undefined,
          };

          const res = await queryAuditLogs(query);
          const list = Array.isArray(res?.data) ? res.data : [];
          setCurrentRows(list);
          if (res?.filters) {
            setActionOpts(res.filters.actions || []);
            setEntityOpts(res.filters.entityTypes || []);
          }
          return {
            data: list,
            total: res?.meta?.total ?? list.length,
            success: true,
          };
        }}
        search={{
          labelWidth: 'auto',
          defaultCollapsed: false,
          span: { xs: 24, sm: 12, md: 6, lg: 6, xl: 6, xxl: 6 },
        }}
        pagination={{
          defaultPageSize: 20,
          showSizeChanger: true,
          pageSizeOptions: [20, 50, 100],
          showTotal: (t, range) => `${range[0]}-${range[1]} / ${t} bản ghi`,
        }}
        scroll={{ x: 960 }}
        options={{ density: true, fullScreen: true, reload: true, setting: true }}
      />

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Chi tiết nhật ký #${selected.id}` : 'Chi tiết nhật ký'}
        width={760}
      >
        {selected && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Thời gian">
                {formatDateTime(selected.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Hành động">
                <Tag color={mauHanhDong(selected.action)}>{selected.action}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Người thực hiện">
                {selected.userName}
                {selected.userId != null ? ` (ID: ${selected.userId})` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="Đối tượng">
                {selected.entityType}
                {selected.entityId ? ` #${selected.entityId}` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ IP">
                <Text code>{selected.ipAddress || '—'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="User-Agent">
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {selected.userAgent || '—'}
                </Text>
              </Descriptions.Item>
            </Descriptions>

            <Tabs
              defaultActiveKey="diff"
              items={[
                {
                  key: 'diff',
                  label: `So sánh dữ liệu (${diffRows.length} trường)`,
                  children: (
                    <Table<DiffRow>
                      rowKey="field"
                      size="small"
                      pagination={false}
                      dataSource={diffRows}
                      columns={[
                        {
                          title: 'Trường dữ liệu',
                          dataIndex: 'field',
                          width: 180,
                          render: (v: string, r) => (
                            <Text strong={r.changed}>{v}</Text>
                          ),
                        },
                        {
                          title: 'Giá trị cũ',
                          dataIndex: 'oldVal',
                          render: (v: string) => (
                            <Text type="secondary" style={{ wordBreak: 'break-word' }}>
                              {v}
                            </Text>
                          ),
                        },
                        {
                          title: 'Giá trị mới / Payload',
                          dataIndex: 'newVal',
                          render: (v: string, r) => (
                            <Text
                              style={{
                                wordBreak: 'break-word',
                                color: r.changed ? '#0958d9' : undefined,
                              }}
                            >
                              {v}
                            </Text>
                          ),
                        },
                      ]}
                    />
                  ),
                },
                {
                  key: 'json',
                  label: 'JSON gốc',
                  children: (
                    <Space direction="vertical" size={12} style={{ width: '100%' }}>
                      <div>
                        <Text strong>Dữ liệu cũ (oldData):</Text>
                        <pre
                          style={{
                            background: '#fafafa',
                            border: '1px solid #f0f0f0',
                            borderRadius: 6,
                            padding: 12,
                            maxHeight: 240,
                            overflow: 'auto',
                            marginTop: 6,
                          }}
                        >
                          {selected.oldData ? JSON.stringify(selected.oldData, null, 2) : 'null'}
                        </pre>
                      </div>
                      <div>
                        <Text strong>Dữ liệu mới (newData):</Text>
                        <pre
                          style={{
                            background: '#fafafa',
                            border: '1px solid #f0f0f0',
                            borderRadius: 6,
                            padding: 12,
                            maxHeight: 320,
                            overflow: 'auto',
                            marginTop: 6,
                          }}
                        >
                          {selected.newData ? JSON.stringify(selected.newData, null, 2) : 'null'}
                        </pre>
                      </div>
                    </Space>
                  ),
                },
              ]}
            />
          </Space>
        )}
      </Drawer>
    </PageContainer>
  );
};

export default AdminAuditLogPage;
