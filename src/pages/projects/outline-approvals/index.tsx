/**
 * Hàng chờ phê duyệt thuyết minh (BGH → Module 5)
 */
import { PageContainer, ProTable } from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { history, useAccess } from '@umijs/max';
import { Alert, Segmented, Space, Tag, Typography } from 'antd';
import { useMemo, useRef, useState } from 'react';
import { formatVnd } from '@/utils/format';
import {
  listOutlineApprovals,
  type OutlineApprovalListItem,
} from '@/services/api/projectOutlineApprovals';
import { OUTLINE_STATUS_MAP, type ProjectOutlineStatus } from '@/services/api/projectOutlines';
import './outline-approvals.less';

type Scope = 'bgh' | 'done';

const OutlineApprovalsPage: React.FC = () => {
  const access = useAccess();
  const actionRef = useRef<any>();
  const defaultScope: Scope = 'bgh';
  const [scope, setScope] = useState<Scope>(defaultScope);

  // Khớp access.canViewOutlineApprovals / BE canView — TC-HC không vào được
  const canView = !!access.canViewOutlineApprovals;

  const scopes = useMemo(() => {
    const items: { label: string; value: Scope }[] = [
      { label: 'Chờ BGH phê duyệt', value: 'bgh' },
      { label: 'Đã xử lý', value: 'done' },
    ];
    return items;
  }, []);

  if (!canView) {
    return (
      <PageContainer>
        <Alert type="error" message="Không có quyền xem hàng chờ phê duyệt thuyết minh." />
      </PageContainer>
    );
  }

  const columns: ProColumns<OutlineApprovalListItem>[] = [
    {
      title: 'Mã TM',
      dataIndex: 'code',
      width: 140,
      render: (_, r) => (
        <a onClick={() => history.push(`/projects/outline-approvals/${r.id}`)}>
          {r.code}
        </a>
      ),
    },
    {
      title: 'Tên đề tài',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: 'Chủ nhiệm',
      dataIndex: 'ownerName',
      width: 160,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span>{r.ownerName || '—'}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {r.ownerUnit || ''}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: 'Điểm TB BM.05a',
      dataIndex: 'averageScore',
      width: 120,
      render: (v) =>
        v != null ? <Tag color="blue">{Number(v).toFixed(2)}</Tag> : '—',
    },
    {
      title: 'KP đề nghị',
      dataIndex: 'requestedBudget',
      width: 140,
      render: (v) => formatVnd(Number(v || 0)),
    },
    {
      title: 'KP duyệt',
      dataIndex: 'approvedBudget',
      width: 140,
      render: (v) => (v != null ? formatVnd(Number(v)) : '—'),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 180,
      render: (_, r) => {
        const meta = OUTLINE_STATUS_MAP[r.status as ProjectOutlineStatus];
        return <Tag color={meta?.color || 'default'}>{meta?.label || r.status}</Tag>;
      },
    },
  ];

  return (
    <PageContainer
      header={{ title: false, breadcrumb: {} }}
      className="oa-list-page"
    >
      <div className="oa-list-hero">
        <div>
          <Typography.Title level={4} style={{ margin: 0, color: '#fff' }}>
            Thuyết minh nhiệm vụ chờ phê duyệt
          </Typography.Title>
        </div>
        <Segmented
          value={scope}
          options={scopes}
          onChange={(v) => {
            setScope(v as Scope);
            actionRef.current?.reload?.();
          }}
        />
      </div>

      <ProTable<OutlineApprovalListItem>
        actionRef={actionRef}
        rowKey="id"
        search={false}
        options={{ reload: true }}
        pagination={{ pageSize: 20 }}
        columns={columns}
        params={{ scope }}
        request={async () => {
          const res = await listOutlineApprovals(scope);
          return { data: res.data || [], success: true };
        }}
        onRow={(r) => ({
          onClick: () => history.push(`/projects/outline-approvals/${r.id}`),
          style: { cursor: 'pointer' },
        })}
      />
    </PageContainer>
  );
};

export default OutlineApprovalsPage;
