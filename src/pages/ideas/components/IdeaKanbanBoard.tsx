import React, { useMemo, useState } from 'react';
import {
  Badge,
  Card,
  Empty,
  Input,
  Modal,
  Space,
  Tag,
  Typography,
  message,
} from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import {
  IDEA_STATUS_MAP,
  updateIdeaKanbanStatus,
  type Idea,
  type IdeaStatus,
} from '@/services/api/ideas';

const { Text, Paragraph } = Typography;

const KANBAN_COLUMNS: Array<{
  status: IdeaStatus;
  title: string;
  order: number;
  headerBg: string;
  borderColor: string;
}> = [
  { status: 'SUBMITTED', title: 'Đã gửi', order: 1, headerBg: '#e6f4ff', borderColor: '#91caff' },
  { status: 'REVIEWING', title: 'Đang sơ loại', order: 2, headerBg: '#fffbe6', borderColor: '#ffe58f' },
  { status: 'APPROVED_INTERNAL', title: 'Đã sơ loại', order: 3, headerBg: '#e6fffb', borderColor: '#87e8de' },
  { status: 'PROPOSED_FOR_ORDER', title: 'Đề xuất đặt hàng', order: 4, headerBg: '#f0f5ff', borderColor: '#adc6ff' },
  { status: 'APPROVED_FOR_ORDER', title: 'Phê duyệt đặt hàng', order: 5, headerBg: '#f6ffed', borderColor: '#b7eb8f' },
  { status: 'REJECTED', title: 'Từ chối', order: 99, headerBg: '#fff2f0', borderColor: '#ffccc7' },
];

interface IdeaKanbanBoardProps {
  ideas: Idea[];
  onSelectIdea: (idea: Idea) => void;
  onStatusChanged: () => void;
}

/**
 * Bảng Kanban/Pipeline kéo thả bằng HTML5 Drag & Drop native.
 * Cho phép kéo tự do giữa các cột; hiển thị cảnh báo khi kéo nhảy cóc/ngược luồng
 * và bắt buộc nhập lý do khi kéo sang cột Từ chối.
 */
const IdeaKanbanBoard: React.FC<IdeaKanbanBoardProps> = ({
  ideas,
  onSelectIdea,
  onStatusChanged,
}) => {
  const [dragIdea, setDragIdea] = useState<Idea | null>(null);
  const [hoverCol, setHoverCol] = useState<IdeaStatus | null>(null);
  const [rejectModalIdea, setRejectModalIdea] = useState<Idea | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [saving, setSaving] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<string, Idea[]> = {};
    for (const col of KANBAN_COLUMNS) map[col.status] = [];
    for (const idea of ideas) {
      if (map[idea.status]) map[idea.status].push(idea);
    }
    return map;
  }, [ideas]);

  const thucHienChuyenTrangThai = async (
    idea: Idea,
    targetStatus: IdeaStatus,
    reason?: string,
  ) => {
    setSaving(true);
    try {
      const res = await updateIdeaKanbanStatus(idea.id, targetStatus, reason);
      if (res.success) {
        message.success(res.message || 'Đã cập nhật trạng thái');
        onStatusChanged();
      } else {
        message.error(res.message || 'Không thể cập nhật trạng thái');
      }
    } catch {
      message.error('Lỗi khi cập nhật trạng thái');
    } finally {
      setSaving(false);
    }
  };

  const handleDrop = (targetStatus: IdeaStatus) => {
    setHoverCol(null);
    if (!dragIdea || dragIdea.status === targetStatus) {
      setDragIdea(null);
      return;
    }

    const idea = dragIdea;
    setDragIdea(null);

    if (targetStatus === 'REJECTED') {
      setRejectModalIdea(idea);
      setRejectReason('');
      return;
    }

    const fromCol = KANBAN_COLUMNS.find((c) => c.status === idea.status);
    const toCol = KANBAN_COLUMNS.find((c) => c.status === targetStatus);
    const isAbnormalJump =
      !fromCol ||
      !toCol ||
      fromCol.status === 'REJECTED' ||
      toCol.order !== fromCol.order + 1;

    if (isAbnormalJump) {
      Modal.confirm({
        title: 'Cảnh báo chuyển trạng thái ngoài quy trình chuẩn',
        icon: <ExclamationCircleOutlined />,
        content: (
          <div>
            Bạn đang kéo ý tưởng <strong>{idea.code}</strong> từ{' '}
            <Tag>{IDEA_STATUS_MAP[idea.status]?.text || idea.status}</Tag> sang{' '}
            <Tag color="blue">{IDEA_STATUS_MAP[targetStatus]?.text || targetStatus}</Tag>.
            <div style={{ marginTop: 8, color: '#cf1322' }}>
              Thao tác này bỏ qua hoặc đi ngược bước duyệt thông thường. Bạn chắc chắn muốn tiếp tục?
            </div>
          </div>
        ),
        okText: 'Vẫn chuyển trạng thái',
        okButtonProps: { danger: true },
        cancelText: 'Hủy',
        onOk: () => thucHienChuyenTrangThai(idea, targetStatus),
      });
      return;
    }

    void thucHienChuyenTrangThai(idea, targetStatus);
  };

  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(230px, 1fr))',
          gap: 12,
          overflowX: 'auto',
          paddingBottom: 8,
        }}
      >
        {KANBAN_COLUMNS.map((col) => {
          const list = grouped[col.status] || [];
          const isOver = hoverCol === col.status;
          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                if (hoverCol !== col.status) setHoverCol(col.status);
              }}
              onDragLeave={() => {
                if (hoverCol === col.status) setHoverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(col.status);
              }}
              style={{
                background: isOver ? '#e6f4ff' : '#f5f5f5',
                border: `1px solid ${isOver ? '#1677ff' : col.borderColor}`,
                borderRadius: 8,
                minHeight: 460,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  background: col.headerBg,
                  borderBottom: `1px solid ${col.borderColor}`,
                  borderTopLeftRadius: 7,
                  borderTopRightRadius: 7,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text strong>{col.title}</Text>
                <Badge count={list.length} showZero color="#1677ff" />
              </div>

              <div style={{ padding: 8, flex: 1 }}>
                {list.length === 0 ? (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Trống"
                    style={{ margin: '24px 0' }}
                  />
                ) : (
                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    {list.map((idea) => (
                      <Card
                        key={idea.id}
                        size="small"
                        hoverable
                        draggable
                        onDragStart={() => setDragIdea(idea)}
                        onDragEnd={() => {
                          setDragIdea(null);
                          setHoverCol(null);
                        }}
                        onClick={() => onSelectIdea(idea)}
                        style={{ cursor: 'grab', borderRadius: 6 }}
                        bodyStyle={{ padding: '10px 12px' }}
                      >
                        <Space
                          direction="vertical"
                          size={4}
                          style={{ width: '100%' }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Text code style={{ fontSize: 11 }}>
                              {idea.code}
                            </Text>
                            {idea.councilAvgWeightedScore != null && (
                              <Tag color="geekblue" style={{ marginInlineEnd: 0 }}>
                                {Number(idea.councilAvgWeightedScore).toFixed(2)} đ
                              </Tag>
                            )}
                          </div>
                          <Paragraph
                            strong
                            ellipsis={{ rows: 2 }}
                            style={{ marginBottom: 0, fontSize: 13 }}
                          >
                            {idea.title}
                          </Paragraph>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {idea.ownerName}
                            {idea.ownerUnit ? ` · ${idea.ownerUnit}` : ''}
                          </Text>
                        </Space>
                      </Card>
                    ))}
                  </Space>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={!!rejectModalIdea}
        title={`Từ chối ý tưởng ${rejectModalIdea?.code || ''}`}
        okText="Xác nhận từ chối"
        okButtonProps={{ danger: true, loading: saving }}
        cancelText="Hủy"
        onCancel={() => setRejectModalIdea(null)}
        onOk={async () => {
          if (!rejectModalIdea) return;
          if (!rejectReason.trim()) {
            message.warning('Vui lòng nhập lý do từ chối');
            return;
          }
          await thucHienChuyenTrangThai(
            rejectModalIdea,
            'REJECTED',
            rejectReason.trim(),
          );
          setRejectModalIdea(null);
        }}
      >
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Nhập lý do từ chối ý tưởng..."
        />
      </Modal>
    </>
  );
};

export default IdeaKanbanBoard;
