import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Button,
  Empty,
  Input,
  Popconfirm,
  Space,
  Spin,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  CommentOutlined,
  DeleteOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useModel } from '@umijs/max';
import dayjs from 'dayjs';
import {
  createIdeaComment,
  deleteIdeaComment,
  getIdeaComments,
  type IdeaCommentItem,
} from '@/services/api/ideas';

const { Text } = Typography;
const { TextArea } = Input;

interface IdeaCommentsPanelProps {
  ideaId: number;
}

/**
 * Khối thảo luận trong chi tiết ý tưởng (hỗ trợ trả lời 1 cấp + thông báo chuông BE).
 */
const IdeaCommentsPanel: React.FC<IdeaCommentsPanelProps> = ({ ideaId }) => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [comments, setComments] = useState<IdeaCommentItem[]>([]);
  const [content, setContent] = useState('');
  const [replyToId, setReplyToId] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const taiDanhSach = useCallback(async () => {
    if (!ideaId) return;
    setLoading(true);
    try {
      const res = await getIdeaComments(ideaId);
      if (res.success && Array.isArray(res.data)) {
        setComments(res.data);
      }
    } catch {
      message.error('Không tải được danh sách thảo luận');
    } finally {
      setLoading(false);
    }
  }, [ideaId]);

  useEffect(() => {
    void taiDanhSach();
    setReplyToId(null);
    setReplyContent('');
  }, [taiDanhSach]);

  const { rootComments, repliesByParent } = useMemo(() => {
    const roots: IdeaCommentItem[] = [];
    const map: Record<number, IdeaCommentItem[]> = {};
    for (const c of comments) {
      if (!c.parentId) {
        roots.push(c);
      } else {
        if (!map[c.parentId]) map[c.parentId] = [];
        map[c.parentId].push(c);
      }
    }
    return { rootComments: roots, repliesByParent: map };
  }, [comments]);

  const guiBinhLuan = async (parentId?: number | null) => {
    const text = (parentId ? replyContent : content).trim();
    if (!text) {
      message.warning('Vui lòng nhập nội dung thảo luận');
      return;
    }
    setSubmitting(true);
    try {
      const res = await createIdeaComment(ideaId, text, parentId);
      if (res.success && res.data) {
        setComments((prev) => [...prev, res.data!]);
        if (parentId) {
          setReplyContent('');
          setReplyToId(null);
        } else {
          setContent('');
        }
      } else {
        message.error(res.message || 'Gửi bình luận thất bại');
      }
    } catch {
      message.error('Gửi bình luận thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const xoaBinhLuan = async (commentId: number) => {
    try {
      const res = await deleteIdeaComment(ideaId, commentId);
      if (res.success) {
        setComments((prev) =>
          prev.filter((c) => c.id !== commentId && c.parentId !== commentId),
        );
        message.success('Đã xóa bình luận');
      } else {
        message.error(res.message || 'Không thể xóa bình luận');
      }
    } catch {
      message.error('Không thể xóa bình luận');
    }
  };

  const coTheXoa = (c: IdeaCommentItem) =>
    currentUser?.id === c.userId || currentUser?.role === 'ADMIN';

  const renderCommentCard = (c: IdeaCommentItem, isReply = false) => (
    <div
      key={c.id}
      style={{
        padding: '10px 12px',
        background: isReply ? '#fafafa' : '#fff',
        border: '1px solid #f0f0f0',
        borderRadius: 8,
        marginLeft: isReply ? 32 : 0,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <Space size={8}>
          <Avatar size={26} icon={<UserOutlined />} />
          <Text strong>{c.userName}</Text>
          {c.userRole && <Tag style={{ marginInlineEnd: 0 }}>{c.userRole}</Tag>}
          <Text type="secondary" style={{ fontSize: 12 }}>
            {c.createdAt ? dayjs(c.createdAt).format('DD/MM/YYYY HH:mm') : ''}
          </Text>
        </Space>
        <Space size={4}>
          {!isReply && (
            <Button
              type="link"
              size="small"
              onClick={() => {
                setReplyToId(replyToId === c.id ? null : c.id);
                setReplyContent('');
              }}
            >
              Trả lời
            </Button>
          )}
          {coTheXoa(c) && (
            <Popconfirm
              title="Xóa bình luận này?"
              okText="Xóa"
              cancelText="Hủy"
              onConfirm={() => void xoaBinhLuan(c.id)}
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      </div>

      <div style={{ marginTop: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {c.content}
      </div>

      {!isReply && replyToId === c.id && (
        <div style={{ marginTop: 10 }}>
          <TextArea
            rows={2}
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder={`Trả lời ${c.userName}...`}
          />
          <Space style={{ marginTop: 6 }}>
            <Button
              type="primary"
              size="small"
              icon={<SendOutlined />}
              loading={submitting}
              onClick={() => void guiBinhLuan(c.id)}
            >
              Gửi trả lời
            </Button>
            <Button size="small" onClick={() => setReplyToId(null)}>
              Hủy
            </Button>
          </Space>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ marginTop: 20 }}>
      <Space style={{ marginBottom: 12 }}>
        <CommentOutlined />
        <Text strong>Thảo luận ({comments.length})</Text>
      </Space>

      <div style={{ marginBottom: 14 }}>
        <TextArea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nhập ý kiến trao đổi, góp ý cho ý tưởng này..."
        />
        <div style={{ marginTop: 8, textAlign: 'right' }}>
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={submitting}
            onClick={() => void guiBinhLuan(null)}
          >
            Gửi bình luận
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {rootComments.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có thảo luận nào"
          />
        ) : (
          <Space direction="vertical" size={10} style={{ width: '100%' }}>
            {rootComments.map((root) => (
              <Space
                key={root.id}
                direction="vertical"
                size={6}
                style={{ width: '100%' }}
              >
                {renderCommentCard(root, false)}
                {(repliesByParent[root.id] || []).map((rep) =>
                  renderCommentCard(rep, true),
                )}
              </Space>
            ))}
          </Space>
        )}
      </Spin>
    </div>
  );
};

export default IdeaCommentsPanel;
