import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Drawer,
  Empty,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DiffOutlined, FileTextOutlined, SwapRightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getOutlineRevisionDiff,
  type OutlineFieldDiff,
  type OutlineFileDiff,
} from '@/services/api/projectOutlines';
import { resolvePublicAssetUrl } from '@/utils/publicAssetUrl';

const { Text } = Typography;

export type ApprovalVersionItem = {
  id: number;
  versionNo: number;
  versionType: string;
  fileName?: string | null;
  fileSize?: number | null;
  outlineFileUrl?: string | null;
  uploadedAt?: string | null;
  explanation?: string | null;
};

interface VersionDiffModalProps {
  open: boolean;
  onClose: () => void;
  outlineId: number;
  versions: ApprovalVersionItem[];
  initialDiffs?: OutlineFieldDiff[];
  initialFileDiff?: OutlineFileDiff | null;
}

function formatSize(bytes?: number | null) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const NHAN_TRUONG_JSON: Record<string, string> = {
  name: 'Tên',
  title: 'Tiêu đề',
  productName: 'Sản phẩm',
  type: 'Loại',
  category: 'Nhóm',
  quantity: 'Số lượng',
  unit: 'Đơn vị',
  quality: 'Chất lượng / Yêu cầu',
  requirement: 'Yêu cầu',
  description: 'Mô tả',
  content: 'Nội dung',
  role: 'Vai trò',
  fullName: 'Họ tên',
  organization: 'Đơn vị',
  email: 'Email',
  startDate: 'Bắt đầu',
  endDate: 'Kết thúc',
  deadline: 'Thời hạn',
  amount: 'Số tiền',
  budget: 'Kinh phí',
  note: 'Ghi chú',
};

const TRUONG_TIEN_TE = new Set([
  'requestedBudget',
  'stateBudget',
  'nonStateBudget',
  'totalBudget',
  'budget',
  'amount',
]);

function dinhDangTien(val: unknown): string {
  const num = Number(val);
  if (!Number.isFinite(num)) return String(val ?? '');
  return `${num.toLocaleString('vi-VN')} đ`;
}

/** Lọc thẻ HTML thô để hiển thị nội dung diff gọn, sạch */
function lamSachChu(val?: string | null): string {
  if (!val) return '';
  return String(val)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Thử parse JSON để hiển thị dạng danh sách đọc được thay vì JSON thô */
function thuParseJson(val: string): unknown | null {
  const s = val.trim();
  if (!s || (!s.startsWith('[') && !s.startsWith('{'))) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

function renderGiaTriDiff(val: string, field: string): React.ReactNode {
  if (!val) return <Text type="secondary">—</Text>;

  // Định dạng tiền tệ cho các trường kinh phí
  if (TRUONG_TIEN_TE.has(field) && /^\d+(\.\d+)?$/.test(val.trim())) {
    return <Text strong>{dinhDangTien(val)}</Text>;
  }

  // Hiển thị thân thiện cho dữ liệu JSON (Sản phẩm dự kiến, Tiến độ, Thành viên, ...)
  const parsed = thuParseJson(val);
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return <Text type="secondary">Không có mục nào</Text>;
    return (
      <Space direction="vertical" size={6} style={{ width: '100%' }}>
        {parsed.map((item, idx) => {
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            const entries = Object.entries(item as Record<string, unknown>).filter(
              ([, v]) => v !== null && v !== undefined && String(v).trim() !== '',
            );
            return (
              <div
                key={idx}
                style={{
                  padding: '6px 8px',
                  background: 'rgba(255,255,255,0.75)',
                  borderRadius: 4,
                  border: '1px solid rgba(0,0,0,0.06)',
                }}
              >
                <Text strong style={{ fontSize: 12 }}>
                  Mục {idx + 1}
                </Text>
                {entries.map(([k, v]) => (
                  <div key={k} style={{ fontSize: 13, marginTop: 2 }}>
                    <Text type="secondary">{NHAN_TRUONG_JSON[k] || k}: </Text>
                    <span>
                      {TRUONG_TIEN_TE.has(k) && /^\d+(\.\d+)?$/.test(String(v))
                        ? dinhDangTien(v)
                        : typeof v === 'object'
                          ? JSON.stringify(v)
                          : lamSachChu(String(v))}
                    </span>
                  </div>
                ))}
              </div>
            );
          }
          return (
            <div key={idx}>
              {idx + 1}. {lamSachChu(String(item))}
            </div>
          );
        })}
      </Space>
    );
  }

  if (parsed && typeof parsed === 'object') {
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
      ([, v]) => v !== null && v !== undefined && String(v).trim() !== '',
    );
    if (entries.length === 0) return <Text type="secondary">—</Text>;
    return (
      <Space direction="vertical" size={2} style={{ width: '100%' }}>
        {entries.map(([k, v]) => (
          <div key={k} style={{ fontSize: 13 }}>
            <Text type="secondary">{NHAN_TRUONG_JSON[k] || k}: </Text>
            <span>
              {typeof v === 'object' ? JSON.stringify(v) : lamSachChu(String(v))}
            </span>
          </div>
        ))}
      </Space>
    );
  }

  return val;
}

const NHOM_TAB_SO_SANH: Array<{
  key: string;
  label: string;
  fields: string[];
}> = [
  {
    key: 'thong-tin-chung',
    label: 'A. Thông tin chung',
    fields: ['title', 'field', 'hostUnit', 'principalInfo', 'members'],
  },
  {
    key: 'to-chuc-chu-tri',
    label: 'Tổ chức chủ trì & đơn vị phối hợp',
    fields: ['hostOrganization', 'partnerUnits'],
  },
  {
    key: 'thuyet-minh-khoa-hoc',
    label: 'B. Thuyết minh khoa học',
    fields: [
      'urgency',
      'detailedObjectives',
      'researchContent',
      'methodology',
      'summary',
      'milestones',
    ],
  },
  {
    key: 'ket-qua-du-kien',
    label: 'Kết quả dự kiến',
    fields: ['expectedProducts', 'expectedResults'],
  },
  {
    key: 'kinh-phi-thuc-hien',
    label: 'Kinh phí thực hiện',
    fields: ['requestedBudget', 'fundingBreakdown', 'budgetMatrix', 'budgetLines'],
  },
  {
    key: 'noi-dung-khac',
    label: 'Nội dung khác',
    fields: ['otherContents'],
  },
  {
    key: 'tai-lieu-dinh-kem',
    label: 'E. Tài liệu đính kèm',
    fields: ['outlineFileUrl', 'appendixFileUrl'],
  },
];

const VersionDiffModal: React.FC<VersionDiffModalProps> = ({
  open,
  onClose,
  outlineId,
  versions,
  initialDiffs,
  initialFileDiff,
}) => {
  const sortedVersions = useMemo(
    () => [...versions].sort((a, b) => a.versionNo - b.versionNo),
    [versions],
  );

  const [fromId, setFromId] = useState<number | undefined>(undefined);
  const [toId, setToId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [diffs, setDiffs] = useState<OutlineFieldDiff[]>([]);
  const [fileDiff, setFileDiff] = useState<OutlineFileDiff | null>(null);

  const taiDiff = useCallback(
    async (fId?: number, tId?: number) => {
      if (!outlineId) return;
      setLoading(true);
      try {
        const res = await getOutlineRevisionDiff(outlineId, {
          fromVersionId: fId,
          toVersionId: tId,
        });
        setDiffs(res.data?.diffs || []);
        setFileDiff(res.data?.fileDiff || null);
      } catch (e: any) {
        message.error(e?.data?.message || e?.message || 'Không tải được so sánh phiên bản');
      } finally {
        setLoading(false);
      }
    },
    [outlineId],
  );

  // Khởi tạo 2 phiên bản mặc định (bản đầu vs bản mới nhất) mỗi lần mở modal
  useEffect(() => {
    if (!open) return;
    if (sortedVersions.length >= 2) {
      const first = sortedVersions[0].id;
      const last = sortedVersions[sortedVersions.length - 1].id;
      setFromId(first);
      setToId(last);
      void taiDiff(first, last);
    } else {
      setFromId(sortedVersions[0]?.id);
      setToId(undefined);
      if (initialDiffs) {
        setDiffs(initialDiffs);
        setFileDiff(initialFileDiff || null);
      } else {
        void taiDiff();
      }
    }
  }, [open, sortedVersions, initialDiffs, initialFileDiff, taiDiff]);

  const versionOptions = useMemo(
    () =>
      sortedVersions.map((v) => ({
        value: v.id,
        label: `v${v.versionNo} · ${v.versionType}${
          v.uploadedAt ? ` (${dayjs(v.uploadedAt).format('DD/MM/YYYY HH:mm')})` : ''
        }`,
      })),
    [sortedVersions],
  );

  const rows = useMemo(
    () =>
      diffs.map((d) => {
        const before = lamSachChu(d.before);
        const after = lamSachChu(d.after);
        return { ...d, before, after, changed: before !== after };
      }),
    [diffs],
  );

  const changedCount = useMemo(
    () => diffs.filter((d) => lamSachChu(d.before) !== lamSachChu(d.after)).length,
    [diffs],
  );

  const columns: ColumnsType<(OutlineFieldDiff & { changed: boolean })> = [
    {
      title: 'Mục nội dung',
      dataIndex: 'label',
      width: 210,
      render: (val: string, r) => (
        <Space direction="vertical" size={2}>
          <Text strong>{val}</Text>
          {r.changed && <Tag color="processing">Đã sửa</Tag>}
        </Space>
      ),
    },
    {
      title: 'Phiên bản trước',
      dataIndex: 'before',
      width: '39%',
      render: (val: string, r) => (
        <div
          style={{
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            padding: '6px 8px',
            borderRadius: 4,
            background: r.changed ? '#fff2f0' : 'transparent',
            border: r.changed ? '1px solid #ffccc7' : 'none',
            minHeight: 32,
          }}
        >
          {renderGiaTriDiff(val, r.field)}
        </div>
      ),
    },
    {
      title: 'Phiên bản sau',
      dataIndex: 'after',
      width: '39%',
      render: (val: string, r) => (
        <div
          style={{
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            padding: '6px 8px',
            borderRadius: 4,
            background: r.changed ? '#f6ffed' : 'transparent',
            border: r.changed ? '1px solid #b7eb8f' : 'none',
            minHeight: 32,
          }}
        >
          {renderGiaTriDiff(val, r.field)}
        </div>
      ),
    },
  ];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="right"
      width="100vw"
      title={
        <Space>
          <DiffOutlined />
          <span>So sánh phiên bản thuyết minh</span>
          <Tag color={changedCount > 0 ? 'blue' : 'default'}>
            {changedCount} mục thay đổi
          </Tag>
        </Space>
      }
      extra={
        <Button type="primary" onClick={onClose}>
          Đóng
        </Button>
      }
      destroyOnClose
    >
      <Space direction="vertical" size={14} style={{ width: '100%' }}>
        {sortedVersions.length >= 2 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              background: '#fafafa',
              borderRadius: 6,
              border: '1px solid #f0f0f0',
            }}
          >
            <Space wrap>
              <Select
                style={{ minWidth: 260 }}
                value={fromId}
                options={versionOptions}
                placeholder="Chọn phiên bản gốc"
                onChange={(v) => {
                  setFromId(v);
                  void taiDiff(v, toId);
                }}
              />
              <SwapRightOutlined style={{ color: '#8c8c8c' }} />
              <Select
                style={{ minWidth: 260 }}
                value={toId}
                options={versionOptions}
                placeholder="Chọn phiên bản so sánh"
                onChange={(v) => {
                  setToId(v);
                  void taiDiff(fromId, v);
                }}
              />
            </Space>
          </div>
        )}

        <Spin spinning={loading}>
          <Tabs
            defaultActiveKey={NHOM_TAB_SO_SANH[0].key}
            items={NHOM_TAB_SO_SANH.map((tab) => {
              const allKnown = new Set(NHOM_TAB_SO_SANH.flatMap((t) => t.fields));
              const tabRows = rows.filter((r) =>
                tab.key === 'noi-dung-khac'
                  ? tab.fields.includes(r.field) || !allKnown.has(r.field)
                  : tab.fields.includes(r.field),
              );
              const soMucThayDoi =
                tabRows.filter((r) => r.changed).length +
                (tab.key === 'tai-lieu-dinh-kem' && fileDiff ? 1 : 0);

              return {
                key: tab.key,
                label: (
                  <Space size={6}>
                    <span>{tab.label}</span>
                    <Badge
                      count={soMucThayDoi}
                      showZero={false}
                      size="small"
                      color="#1677ff"
                    />
                  </Space>
                ),
                children: (
                  <Space direction="vertical" size={14} style={{ width: '100%' }}>
                    {tab.key === 'tai-lieu-dinh-kem' && fileDiff && (
                      <Table
                        size="small"
                        bordered
                        pagination={false}
                        rowKey="k"
                        dataSource={[
                          {
                            k: 'file',
                            label: 'File thuyết minh',
                            before: fileDiff.before,
                            after: fileDiff.after,
                          },
                        ]}
                        columns={[
                          {
                            title: 'Tệp đính kèm',
                            dataIndex: 'label',
                            width: 210,
                            render: (v: string) => (
                              <Space>
                                <FileTextOutlined />
                                <Text strong>{v}</Text>
                              </Space>
                            ),
                          },
                          {
                            title: 'Phiên bản trước',
                            dataIndex: 'before',
                            width: '39%',
                            render: (f: OutlineFileDiff['before']) =>
                              f?.fileName ? (
                                <Space wrap>
                                  {f.url ? (
                                    <a
                                      href={resolvePublicAssetUrl(f.url)}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {f.fileName}
                                    </a>
                                  ) : (
                                    <Text>{f.fileName}</Text>
                                  )}
                                  <Text type="secondary">({formatSize(f.fileSize)})</Text>
                                </Space>
                              ) : (
                                <Text type="secondary">—</Text>
                              ),
                          },
                          {
                            title: 'Phiên bản sau',
                            dataIndex: 'after',
                            width: '39%',
                            render: (f: OutlineFileDiff['after']) =>
                              f?.fileName ? (
                                <Space wrap>
                                  {f.url ? (
                                    <a
                                      href={resolvePublicAssetUrl(f.url)}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {f.fileName}
                                    </a>
                                  ) : (
                                    <Text>{f.fileName}</Text>
                                  )}
                                  <Text type="secondary">({formatSize(f.fileSize)})</Text>
                                </Space>
                              ) : (
                                <Text type="secondary">—</Text>
                              ),
                          },
                        ]}
                      />
                    )}

                    {tabRows.length === 0 ? (
                      tab.key === 'tai-lieu-dinh-kem' && fileDiff ? null : (
                        <Empty
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                          description="Không có khác biệt ở mục này"
                        />
                      )
                    ) : (
                      <Table
                        size="small"
                        bordered
                        rowKey="field"
                        dataSource={tabRows}
                        columns={columns}
                        pagination={false}
                      />
                    )}
                  </Space>
                ),
              };
            })}
          />
        </Spin>
      </Space>
    </Drawer>
  );
};

export default VersionDiffModal;
