/**
 * US-05-01 bước 1 — danh sách dự thảo hợp đồng BM.06
 * Mặc định chỉ nhiệm vụ mình tham gia; văn phòng có thêm «Tất cả».
 */
import {
  downloadProjectContract,
  nhanTrangThaiHopDong,
  queryProjectContracts,
  type ProjectContract,
  type ProjectContractStatus,
} from '@/services/api/projectContracts';
import { formatVnd } from '@/utils/format';
import { DownloadOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { history, useAccess } from '@umijs/max';
import { Alert, Button, message, Segmented, Space, Tag } from 'antd';
import dayjs from 'dayjs';
import { useRef, useState } from 'react';

const ProjectContractsPage: React.FC = () => {
  const access = useAccess();
  const actionRef = useRef<ActionType>();
  /** PKH / BGH / KH-TC mới được xem toàn trường */
  const canXemTatCa = !!(
    access.canContractManage ||
    access.canManageProjectContracts ||
    access.canBghSign ||
    access.canBudgetConfirm ||
    access.canConfirmOutlineBudget ||
    access.canApproveOutlineRevisionBgh
  );
  const [scope, setScope] = useState<'mine' | 'all'>('mine');

  if (!access.canViewProjectContracts) {
    return (
      <PageContainer>
        <Alert type="error" message="Không có quyền xem dự thảo hợp đồng." />
      </PageContainer>
    );
  }

  const columns: ProColumns<ProjectContract>[] = [
    {
      title: 'Số HĐ',
      dataIndex: 'contract_no',
      width: 140,
      render: (_, r) => r.contract_no || '—',
    },
    {
      title: 'Mã TM',
      width: 130,
      render: (_, r) => {
        const code = r.outline?.code || String(r.project_outline_id);
        const outlineId = r.project_outline_id;
        if (!outlineId) return code;
        return (
          <a
            onClick={(e) => {
              e.stopPropagation();
              history.push(`/projects/outlines/form/${outlineId}`);
            }}
          >
            {code}
          </a>
        );
      },
    },
    {
      title: 'Tên nhiệm vụ',
      ellipsis: true,
      render: (_, r) => r.outline?.title || '—',
    },
    {
      title: 'CNNV',
      width: 140,
      hideInSearch: true,
      render: (_, r) => r.outline?.owner_name || '—',
    },
    {
      title: 'KP duyệt',
      width: 120,
      hideInSearch: true,
      render: (_, r) =>
        r.outline?.approved_budget !== null &&
        r.outline?.approved_budget !== undefined
          ? formatVnd(r.outline.approved_budget)
          : '—',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 130,
      valueType: 'select',
      valueEnum: {
        HOP_DONG_DRAFT: { text: 'Dự thảo' },
        HOP_DONG_CHO_CNNV: { text: 'Chờ CNNV xác nhận' },
        HOP_DONG_CHO_KY: { text: 'Chờ BGH ký' },
        HOP_DONG_DA_KY: { text: 'Đã ký' },
      },
      render: (_, r) => {
        const m = nhanTrangThaiHopDong(
          r.status as ProjectContractStatus,
          r.cnnv_confirmed_at,
        );
        return <Tag color={m.color}>{m.text}</Tag>;
      },
    },
    {
      title: 'Phiên bản',
      dataIndex: 'version',
      width: 90,
      hideInSearch: true,
    },
    {
      title: 'Sinh lúc',
      width: 150,
      hideInSearch: true,
      render: (_, r) =>
        r.generated_at ? dayjs(r.generated_at).format('HH:mm DD/MM/YYYY') : '—',
    },
    {
      title: '',
      width: 220,
      hideInSearch: true,
      render: (_, r) => (
        <Space>
          <a onClick={() => history.push(`/projects/contracts/${r.id}`)}>
            Chi tiết
          </a>
          {r.status === 'HOP_DONG_DA_KY' && (
            <a
              onClick={() =>
                history.push(`/projects/execution/${r.project_outline_id}`)
              }
            >
              Triển khai
            </a>
          )}
          <Button
            type="link"
            size="small"
            icon={<DownloadOutlined />}
            onClick={() =>
              downloadProjectContract(r.id, r.file_name).catch((e) =>
                message.error(e?.message || 'Tải thất bại'),
              )
            }
          >
            Tải
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <PageContainer title="Hợp đồng nhiệm vụ">
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Hệ thống tự sinh dự thảo khi lãnh đạo phê duyệt thuyết minh."
        description="Mở chi tiết để phân bổ mục chi, trình CNNV, BGH ký và phát hành. Sau khi đã ký: tạm ứng / tiến độ / điều chỉnh / mua sắm / hồ sơ đề nghị ĐGKQNV. Nghiệm thu → thanh lý nằm ở menu «Nghiệm thu, thanh lý nhiệm vụ»."
      />
      {canXemTatCa && (
        <div style={{ marginBottom: 12 }}>
          <Segmented
            value={scope}
            options={[
              { label: 'Nhiệm vụ của tôi', value: 'mine' },
              { label: 'Tất cả', value: 'all' },
            ]}
            onChange={(v) => {
              setScope(v as 'mine' | 'all');
              actionRef.current?.reload?.();
            }}
          />
        </div>
      )}
      <ProTable<ProjectContract>
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        search={{ labelWidth: 'auto' }}
        params={{ scope }}
        request={async (params) => {
          const res = await queryProjectContracts({
            page: params.current,
            perPage: params.pageSize,
            keyword: params.contract_no || params.keyword,
            status: params.status as string | undefined,
            scope: canXemTatCa ? scope : 'mine',
          });
          return {
            data: res.data || [],
            success: res.success !== false,
            total: res.meta?.total ?? 0,
          };
        }}
        pagination={{ pageSize: 10 }}
      />
    </PageContainer>
  );
};

export default ProjectContractsPage;
