/**
 * Danh sách ý tưởng
 * Hiển thị toàn bộ ý tưởng trong hệ thống
 * Theo specs/ideas-v3-final.md
 */
import { PageContainer, ProTable } from '@ant-design/pro-components';
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import { Badge, Button, Card, Col, Drawer, Descriptions, Progress, Row, Space, Tag, Typography, Alert, Popconfirm, message } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, FileAddOutlined, LinkOutlined, TrophyOutlined } from '@ant-design/icons';
import IdeaCommentsPanel from '../components/IdeaCommentsPanel';
import { MAX_WEIGHTED_SCORE, SCORING_CRITERIA } from '@/services/api/ideaCouncil';
import { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { history, useAccess } from '@umijs/max';
import {
  queryIdeas,
  inviteIdeaToOutline,
  IDEA_STATUS_MAP,
  IDEA_PRIORITY_MAP,
  type Idea,
  type ProjectLevel,
} from '@/services/api/ideas';
import {
  labelLevel,
  loadDepartmentSelectOptions,
  loadFieldSelectOptions,
  loadIdeaLevelOptions,
  type LevelMeta,
  type SelectOption,
} from '@/utils/researchCatalogOptions';

const REJECT_STAGE_MAP: Record<string, string> = {
  PHONG_KH_SO_LOAI: 'Bị từ chối ở giai đoạn sơ loại (Phòng KH)',
  HOI_DONG_DE_XUAT: 'Bị từ chối ở giai đoạn Hội đồng đề xuất',
  LANH_DAO_PHE_DUYET: 'Bị từ chối ở giai đoạn Lãnh đạo phê duyệt',
};

const { Text } = Typography;

const IdeaListPage: React.FC = () => {
  const access = useAccess();
  const actionRef = useRef<ActionType>();
  const [invitingId, setInvitingId] = useState<number | null>(null);
  const duocMoiThuyetMinh = !!(access.canReviewIdea || access.canApproveIdea);

  const moiThuyetMinh = async (idea: Idea) => {
    setInvitingId(idea.id);
    try {
      const res = await inviteIdeaToOutline(idea.id);
      if (res.success && res.data) {
        message.success(res.message || `Đã mời thuyết minh ${res.data.outlineCode}`);
      } else {
        message.error(res.message || 'Không thể mời thực hiện thuyết minh');
      }
    } catch {
      message.error('Lỗi khi mời thực hiện thuyết minh');
    } finally {
      setInvitingId(null);
    }
  };
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentIdea, setCurrentIdea] = useState<Idea | null>(null);
  const [unitOptions, setUnitOptions] = useState<SelectOption[]>([]);
  const [fieldOptions, setFieldOptions] = useState<SelectOption[]>([]);
  const [levelOptions, setLevelOptions] = useState<SelectOption[]>([]);
  const [levelMeta, setLevelMeta] = useState<Record<string, LevelMeta>>({});

  // Tải đơn vị / lĩnh vực / cấp từ danh mục
  useEffect(() => {
    void (async () => {
      const [units, fields, levels] = await Promise.all([
        loadDepartmentSelectOptions(),
        loadFieldSelectOptions(),
        loadIdeaLevelOptions(),
      ]);
      setUnitOptions(units);
      setFieldOptions(fields);
      setLevelOptions(levels.options);
      setLevelMeta(levels.meta);
    })();
  }, []);

  // Xem chi tiết ý tưởng
  const handleView = (record: Idea) => {
    setCurrentIdea(record);
    setDrawerVisible(true);
  };

  // Columns definition
  const columns: ProColumns<Idea>[] = [
    {
      title: 'Mã ý tưởng',
      dataIndex: 'code',
      width: 130,
      copyable: true,
    },
    {
      title: 'Tiêu đề',
      dataIndex: 'title',
      width: 160,
      ellipsis: false,
      onCell: () => ({ style: { whiteSpace: 'normal', wordBreak: 'break-word' } }),
    },
    {
      title: 'Người đề xuất',
      dataIndex: 'ownerName',
      width: 150,
      hideInSearch: true,
    },
    {
      title: 'Đơn vị',
      dataIndex: 'ownerUnit',
      width: 130,
      valueType: 'select',
      fieldProps: {
        options: unitOptions,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: 'Chọn đơn vị',
      },
    },
    {
      title: 'Lĩnh vực',
      dataIndex: 'field',
      width: 140,
      valueType: 'select',
      fieldProps: {
        options: fieldOptions,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: 'Chọn lĩnh vực',
      },
    },
    {
      title: 'Cấp ý tưởng',
      dataIndex: 'suitableLevels',
      width: 170,
      ellipsis: false,
      onCell: () => ({ style: { whiteSpace: 'normal', wordBreak: 'break-word' } }),
      valueType: 'select',
      fieldProps: {
        mode: 'multiple',
        options: levelOptions,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: 'Chọn cấp ý tưởng',
        // Input cùng chiều rộng mặc định như "Mã ý tưởng"; dropdown rộng để đọc hết
        popupMatchSelectWidth: false,
        listHeight: 360,
        dropdownStyle: { minWidth: 420 },
      },
      render: (_, record) => (
        <Space size={[4, 4]} wrap>
          {(record.suitableLevels || []).map((level) => {
            const meta = labelLevel(level, levelMeta);
            return (
              <Tag
                key={level}
                color={meta.color}
                style={{ whiteSpace: 'normal', height: 'auto', maxWidth: '100%', display: 'inline-block', wordBreak: 'break-word', marginInlineEnd: 0 }}
              >
                {meta.text}
              </Tag>
            );
          })}
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 200,
      valueType: 'select',
      valueEnum: Object.entries(IDEA_STATUS_MAP).reduce((acc, [key, val]) => {
        acc[key] = { text: val.text, status: val.color as any };
        return acc;
      }, {} as Record<string, { text: string; status: string }>),
      render: (_, record) => {
        const status = IDEA_STATUS_MAP[record.status];
        return (
          <Space direction="vertical" size={0}>
            <Badge status={status.color as any} text={status.text} />
            {record.status === 'APPROVED_FOR_ORDER' && duocMoiThuyetMinh ? (
              <Button
                type="link"
                size="small"
                icon={<FileAddOutlined />}
                loading={invitingId === record.id}
                style={{ paddingInline: 0, height: 'auto' }}
                onClick={() => void moiThuyetMinh(record)}
              >
                Mời thực hiện thuyết minh
              </Button>
            ) : null}
            {record.status === 'APPROVED_FOR_ORDER' && record.linkedProposalId ? (
              <Button
                type="link"
                size="small"
                icon={<LinkOutlined />}
                style={{ paddingInline: 0, height: 'auto' }}
                onClick={() => history.push(`/projects/register/form/${record.linkedProposalId}`)}
              >
                Xem đề xuất đề tài
              </Button>
            ) : null}
          </Space>
        );
      },
    },
    {
      title: 'Ngày gửi',
      dataIndex: 'createdAt',
      width: 120,
      hideInSearch: true,
      render: (_, record) => (record.createdAt ? dayjs(record.createdAt).format('DD-MM-YYYY') : '—'),
    },
    {
      title: 'Thời gian',
      dataIndex: 'dateRange',
      valueType: 'dateRange',
      hideInTable: true,
      search: {
        transform: (value) => ({
          startDate: value[0],
          endDate: value[1],
        }),
      },
    },
    {
      title: 'Hành động',
      valueType: 'option',
      width: 140,
      render: (_, record) => (
        <Button
          key="view"
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handleView(record)}
        >
          Xem
        </Button>
      ),
    },
  ];

  return (
    <PageContainer>
      <ProTable<Idea>
        headerTitle="Danh sách ý tưởng"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        request={async (params) => {
          const { current, pageSize, code, title, suitableLevels, ownerUnit, unit, ...rest } =
            params;
          const result = await queryIdeas({
            page: current,
            perPage: pageSize,
            keyword: code || title,
            suitableLevels: suitableLevels as ProjectLevel[],
            // ProTable gửi ownerUnit; BE nhận unit
            unit: (ownerUnit || unit) as string | undefined,
            ...rest,
          });
          return {
            data: result.data,
            total: result.meta?.total || 0,
            success: result.success,
          };
        }}
        search={{
          labelWidth: 'auto',
          defaultCollapsed: false,
        }}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) => `Đang xem ${range[0]}-${range[1]} trên tổng ${total} mục`,
        }}
        tableLayout="fixed"
        options={{
          density: true,
          fullScreen: true,
          reload: true,
          setting: true,
        }}
      />

      {/* Drawer xem chi tiết */}
      <Drawer
        title="Chi tiết ý tưởng"
        width="50vw"
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        extra={
          <Space>
            <Button onClick={() => setDrawerVisible(false)}>Đóng</Button>
          </Space>
        }
      >
        {currentIdea && (
          <>
            {/* Thông báo nếu bị từ chối */}
            {currentIdea.status === 'REJECTED' && currentIdea.rejectedStage && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 16 }}
                message={REJECT_STAGE_MAP[currentIdea.rejectedStage]}
                description={
                  <>
                    <div><strong>Lý do:</strong> {currentIdea.rejectedReason || 'Không có lý do'}</div>
                    {currentIdea.rejectedAt && (
                      <div><strong>Thời gian:</strong> {new Date(currentIdea.rejectedAt).toLocaleString('vi-VN')}</div>
                    )}
                  </>
                }
              />
            )}

            {currentIdea.status === 'APPROVED_FOR_ORDER' && (
              <Alert
                type="success"
                showIcon
                icon={<FileAddOutlined />}
                style={{ marginBottom: 16 }}
                message="Ý tưởng đã phê duyệt đặt hàng"
                description="Mời chủ nhiệm lập thuyết minh Module 4. Hệ thống tạo bản nháp thuyết minh và gửi thông báo cho chủ nhiệm."
                action={
                  <Space direction="vertical" size={8}>
                    {duocMoiThuyetMinh && (
                      <Button
                        type="primary"
                        size="small"
                        icon={<FileAddOutlined />}
                        loading={invitingId === currentIdea.id}
                        onClick={() => void moiThuyetMinh(currentIdea)}
                      >
                        Mời thực hiện thuyết minh
                      </Button>
                    )}
                    {currentIdea.linkedProposalId ? (
                      <Button
                        size="small"
                        icon={<LinkOutlined />}
                        onClick={() =>
                          history.push(`/projects/register/form/${currentIdea.linkedProposalId}`)
                        }
                      >
                        Xem đề xuất đề tài
                      </Button>
                    ) : null}
                  </Space>
                }
              />
            )}

            {/* Kết quả chấm điểm Hội đồng */}
            {currentIdea.councilAvgWeightedScore != null && (
              <Card 
                title={
                  <Space>
                    <TrophyOutlined />
                    <span>Kết quả chấm điểm Hội đồng KH&ĐT</span>
                  </Space>
                }
                size="small" 
                style={{ marginBottom: 16 }}
              >
                <Row gutter={16}>
                  <Col span={8}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 13, color: '#8c8c8c', marginBottom: 4 }}>Điểm TB (trọng số)</div>
                      <div style={{ 
                        fontSize: 28, 
                        fontWeight: 'bold',
                        color: currentIdea.councilRecommendation === 'PROPOSE_ORDER' ? '#52c41a' : '#ff4d4f',
                      }}>
                        {currentIdea.councilAvgWeightedScore.toFixed(2)}
                        <span style={{ fontSize: 14, color: '#8c8c8c' }}> / {MAX_WEIGHTED_SCORE}</span>
                      </div>
                    </div>
                  </Col>
                  <Col span={8}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 13, color: '#8c8c8c', marginBottom: 4 }}>Số phiếu</div>
                      <div style={{ fontSize: 24, fontWeight: 500 }}>
                        {currentIdea.councilSubmittedCount}/{currentIdea.councilMemberCount}
                      </div>
                    </div>
                  </Col>
                  <Col span={8}>
                    <div style={{ textAlign: 'center', paddingTop: 8 }}>
                      {currentIdea.councilRecommendation === 'PROPOSE_ORDER' ? (
                        <Tag color="success" icon={<CheckCircleOutlined />} style={{ fontSize: 13, padding: '4px 12px' }}>
                          ĐỀ XUẤT ĐẶT HÀNG
                        </Tag>
                      ) : (
                        <Tag color="error" icon={<CloseCircleOutlined />} style={{ fontSize: 13, padding: '4px 12px' }}>
                          KHÔNG ĐỀ XUẤT
                        </Tag>
                      )}
                    </div>
                  </Col>
                </Row>
                <div style={{ marginTop: 12 }}>
                  <Row gutter={[8, 8]}>
                    {SCORING_CRITERIA.map(criteria => {
                      const avgKey = `councilAvg${criteria.key.charAt(0).toUpperCase() + criteria.key.slice(1)}Score` as keyof typeof currentIdea;
                      const avgScore = (currentIdea[avgKey] as number) || 0;
                      return (
                        <Col span={12} key={criteria.key}>
                          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                            <Text type="secondary" style={{ fontSize: 13 }}>
                              {criteria.name} ({(criteria.weight * 100).toFixed(0)}%)
                            </Text>
                            <Progress
                              percent={avgScore * 10}
                              size="small"
                              style={{ width: 100 }}
                              format={() => avgScore.toFixed(1)}
                              strokeColor={avgScore >= 7 ? '#52c41a' : avgScore >= 5 ? '#faad14' : '#ff4d4f'}
                            />
                          </Space>
                        </Col>
                      );
                    })}
                  </Row>
                </div>
                {currentIdea.councilScoredAt && (
                  <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
                    Chấm điểm: {new Date(currentIdea.councilScoredAt).toLocaleString('vi-VN')}
                  </Text>
                )}
              </Card>
            )}

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Mã ý tưởng">{currentIdea.code}</Descriptions.Item>
              <Descriptions.Item label="Tiêu đề">{currentIdea.title}</Descriptions.Item>
              <Descriptions.Item label="Lĩnh vực">{currentIdea.field}</Descriptions.Item>
              <Descriptions.Item label="Cấp ý tưởng/đề tài">
                <Space size={[0, 4]} wrap>
                  {currentIdea.suitableLevels.map(level => (
                    <Tag key={level} color={labelLevel(level, levelMeta).color}>
                      {labelLevel(level, levelMeta).text}
                    </Tag>
                  ))}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Người đề xuất">{currentIdea.ownerName}</Descriptions.Item>
              <Descriptions.Item label="Đơn vị">{currentIdea.ownerUnit}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Badge 
                  status={IDEA_STATUS_MAP[currentIdea.status].color as any} 
                  text={IDEA_STATUS_MAP[currentIdea.status].text} 
                />
              </Descriptions.Item>
              <Descriptions.Item label="Mức ưu tiên">
                {currentIdea.priority ? (
                  <Tag color={IDEA_PRIORITY_MAP[currentIdea.priority].color}>
                    {IDEA_PRIORITY_MAP[currentIdea.priority].text}
                  </Tag>
                ) : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Tóm tắt">{currentIdea.summary}</Descriptions.Item>
              {currentIdea.noteForReview && (
                <Descriptions.Item label="Ghi chú xét duyệt">
                  <Text type="secondary">{currentIdea.noteForReview}</Text>
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Ngày tạo">
                {new Date(currentIdea.createdAt).toLocaleString('vi-VN')}
              </Descriptions.Item>
              <Descriptions.Item label="Cập nhật">
                {new Date(currentIdea.updatedAt).toLocaleString('vi-VN')}
              </Descriptions.Item>
            </Descriptions>
            <IdeaCommentsPanel ideaId={currentIdea.id} />
          </>
        )}
      </Drawer>
    </PageContainer>
  );
};

export default IdeaListPage;
