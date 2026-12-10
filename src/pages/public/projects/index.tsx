import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Input,
  Layout,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EyeOutlined,
  LoginOutlined,
  HomeOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { history, useModel } from '@umijs/max';
import {
  layChiTietDeTaiCongKhai,
  layDanhSachDeTaiCongKhai,
  type PublicProjectDetail,
  type PublicProjectItem,
} from '@/services/api/publicProjects';

const { Header, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const NHAN_CAP_DE_TAI: Record<string, string> = {
  CO_SO: 'Cấp cơ sở',
  TRUONG: 'Cấp trường',
  BO: 'Cấp Bộ',
  NHA_NUOC: 'Cấp Nhà nước',
};

const NHAN_TRANG_THAI_THUC_HIEN: Record<string, { label: string; color: string }> = {
  CHUA_TRIEN_KHAI: { label: 'Chưa triển khai', color: 'default' },
  DANG_THUC_HIEN: { label: 'Đang thực hiện', color: 'processing' },
  CHO_NGHIEM_THU: { label: 'Chờ nghiệm thu', color: 'warning' },
  DA_NGHIEM_THU: { label: 'Đã nghiệm thu', color: 'success' },
  DA_THANH_LY: { label: 'Đã thanh lý', color: 'green' },
  TAM_DUNG: { label: 'Tạm dừng', color: 'orange' },
  HUY: { label: 'Hủy', color: 'error' },
};

const NHAN_VAI_TRO_TV: Record<string, string> = {
  CHU_NHIEM: 'Chủ nhiệm đề tài',
  THU_KY: 'Thư ký khoa học',
  THANH_VIEN_CHINH: 'Thành viên chính',
  THANH_VIEN: 'Thành viên tham gia',
  KY_THUAT_VIEN: 'Kỹ thuật viên',
};

function hienThiTrangThai(item: PublicProjectItem) {
  if (item.executionStatus && NHAN_TRANG_THAI_THUC_HIEN[item.executionStatus]) {
    const info = NHAN_TRANG_THAI_THUC_HIEN[item.executionStatus];
    return <Tag color={info.color}>{info.label}</Tag>;
  }
  if (item.status === 'SAN_SANG_THUC_HIEN') {
    return <Tag color="blue">Đã phê duyệt</Tag>;
  }
  return <Tag color="geekblue">Đang thẩm định</Tag>;
}

const PublicProjectsPage: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const daDangNhap = Boolean(initialState?.currentUser);

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PublicProjectItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);

  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [level, setLevel] = useState<string | undefined>(undefined);
  const [year, setYear] = useState<number | undefined>(undefined);
  const [executionStatus, setExecutionStatus] = useState<string | undefined>(undefined);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<PublicProjectDetail | null>(null);

  const namOptions = useMemo(() => {
    const namHienTai = new Date().getFullYear();
    const list: Array<{ label: string; value: number }> = [];
    for (let y = namHienTai + 1; y >= namHienTai - 10; y -= 1) {
      list.push({ label: String(y), value: y });
    }
    return list;
  }, []);

  const taiDanhSach = useCallback(async () => {
    setLoading(true);
    try {
      const res = await layDanhSachDeTaiCongKhai({
        q: keyword || undefined,
        level,
        year,
        executionStatus,
        page,
        perPage,
      });
      setItems(res.data || []);
      setTotal(res.meta?.total || 0);
    } catch (err: any) {
      message.error(err?.message || 'Không thể tải danh sách đề tài.');
    } finally {
      setLoading(false);
    }
  }, [keyword, level, year, executionStatus, page, perPage]);

  useEffect(() => {
    taiDanhSach();
  }, [taiDanhSach]);

  const moChiTiet = async (id: number) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const res = await layChiTietDeTaiCongKhai(id);
      setDetail(res.data);
    } catch (err: any) {
      message.error(err?.message || 'Không thể tải chi tiết đề tài.');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const datLaiBoLoc = () => {
    setSearchInput('');
    setKeyword('');
    setLevel(undefined);
    setYear(undefined);
    setExecutionStatus(undefined);
    setPage(1);
  };

  const columns: ColumnsType<PublicProjectItem> = [
    {
      title: 'Mã đề tài',
      dataIndex: 'code',
      width: 140,
      render: (val: string) => <Text strong>{val || '—'}</Text>,
    },
    {
      title: 'Tên đề tài',
      dataIndex: 'title',
      ellipsis: true,
      render: (val: string, record) => (
        <a onClick={() => moChiTiet(record.id)}>{val}</a>
      ),
    },
    {
      title: 'Lĩnh vực',
      dataIndex: 'field',
      width: 160,
      ellipsis: true,
      render: (val: string | null) => val || '—',
    },
    {
      title: 'Cấp đề tài',
      dataIndex: 'level',
      width: 130,
      render: (val: string | null) =>
        val ? NHAN_CAP_DE_TAI[val] || val : '—',
    },
    {
      title: 'Năm',
      dataIndex: 'year',
      width: 80,
      align: 'center',
      render: (val: number | null) => val || '—',
    },
    {
      title: 'Chủ nhiệm',
      dataIndex: 'ownerName',
      width: 170,
      ellipsis: true,
    },
    {
      title: 'Đơn vị chủ trì',
      dataIndex: 'hostUnit',
      width: 190,
      ellipsis: true,
      render: (val: string | null) => val || '—',
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 145,
      render: (_, record) => hienThiTrangThai(record),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 110,
      align: 'center',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => moChiTiet(record.id)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f7fa' }}>
      <Header
        style={{
          background: '#001529',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Space>
          <Title level={4} style={{ color: '#fff', margin: 0 }}>
            Cổng tra cứu đề tài KH&CN
          </Title>
        </Space>
        <Space>
          {daDangNhap ? (
            <Button
              type="primary"
              icon={<HomeOutlined />}
              onClick={() => history.push('/home')}
            >
              Vào hệ thống quản lý
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<LoginOutlined />}
              onClick={() => history.push('/login')}
            >
              Đăng nhập
            </Button>
          )}
        </Space>
      </Header>

      <Content style={{ padding: '24px', maxWidth: 1360, width: '100%', margin: '0 auto' }}>
        <Card style={{ marginBottom: 16 }}>
          <Row gutter={[12, 12]} align="middle">
            <Col xs={24} md={9}>
              <Input
                allowClear
                value={searchInput}
                placeholder="Tìm theo mã đề tài, tên đề tài, chủ nhiệm, lĩnh vực..."
                prefix={<SearchOutlined />}
                onChange={(e) => setSearchInput(e.target.value)}
                onPressEnter={() => {
                  setPage(1);
                  setKeyword(searchInput.trim());
                }}
              />
            </Col>
            <Col xs={12} md={4}>
              <Select
                allowClear
                style={{ width: '100%' }}
                placeholder="Cấp đề tài"
                value={level}
                onChange={(v) => {
                  setPage(1);
                  setLevel(v);
                }}
                options={Object.entries(NHAN_CAP_DE_TAI).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Col>
            <Col xs={12} md={3}>
              <Select
                allowClear
                style={{ width: '100%' }}
                placeholder="Năm"
                value={year}
                onChange={(v) => {
                  setPage(1);
                  setYear(v);
                }}
                options={namOptions}
              />
            </Col>
            <Col xs={24} md={4}>
              <Select
                allowClear
                style={{ width: '100%' }}
                placeholder="Trạng thái thực hiện"
                value={executionStatus}
                onChange={(v) => {
                  setPage(1);
                  setExecutionStatus(v);
                }}
                options={Object.entries(NHAN_TRANG_THAI_THUC_HIEN).map(
                  ([value, info]) => ({
                    value,
                    label: info.label,
                  }),
                )}
              />
            </Col>
            <Col xs={24} md={4}>
              <Space>
                <Button
                  type="primary"
                  icon={<SearchOutlined />}
                  onClick={() => {
                    setPage(1);
                    setKeyword(searchInput.trim());
                  }}
                >
                  Tìm kiếm
                </Button>
                <Button icon={<ReloadOutlined />} onClick={datLaiBoLoc}>
                  Đặt lại
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>

        <Card
          title={`Danh sách đề tài công khai (${total})`}
          extra={
            <Text type="secondary">
              Thông tin cá nhân nhạy cảm (SĐT, Email, CCCD) được ẩn theo quy định
            </Text>
          }
        >
          <Table<PublicProjectItem>
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={items}
            scroll={{ x: 1100 }}
            pagination={{
              current: page,
              pageSize: perPage,
              total,
              showSizeChanger: true,
              pageSizeOptions: [12, 24, 50],
              showTotal: (t) => `Tổng ${t} đề tài`,
              onChange: (p, ps) => {
                setPage(p);
                setPerPage(ps);
              },
            }}
          />
        </Card>
      </Content>

      <Modal
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={[
          <Button key="close" onClick={() => setDetailOpen(false)}>
            Đóng
          </Button>,
        ]}
        title={detail ? `${detail.code} — ${detail.title}` : 'Chi tiết đề tài'}
        width={820}
      >
        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : detail ? (
          <>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Mã đề tài">{detail.code}</Descriptions.Item>
              <Descriptions.Item label="Năm">{detail.year || '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp đề tài">
                {detail.level ? NHAN_CAP_DE_TAI[detail.level] || detail.level : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Lĩnh vực">{detail.field || '—'}</Descriptions.Item>
              <Descriptions.Item label="Chủ nhiệm đề tài">{detail.ownerName}</Descriptions.Item>
              <Descriptions.Item label="Đơn vị chủ trì">
                {detail.hostUnit || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian thực hiện">
                {detail.startDate || detail.endDate
                  ? `${detail.startDate || '?'} → ${detail.endDate || '?'}`
                  : detail.durationMonths
                    ? `${detail.durationMonths} tháng`
                    : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                {hienThiTrangThai(detail)}
              </Descriptions.Item>
            </Descriptions>

            {detail.summary && (
              <>
                <Divider orientation="left" plain>
                  Tóm tắt đề tài
                </Divider>
                <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{detail.summary}</Paragraph>
              </>
            )}

            {detail.detailedObjectives && (
              <>
                <Divider orientation="left" plain>
                  Mục tiêu nghiên cứu
                </Divider>
                <Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                  {detail.detailedObjectives}
                </Paragraph>
              </>
            )}

            {detail.researchContent && (
              <>
                <Divider orientation="left" plain>
                  Nội dung nghiên cứu
                </Divider>
                <Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                  {detail.researchContent}
                </Paragraph>
              </>
            )}

            {detail.members?.length > 0 && (
              <>
                <Divider orientation="left" plain>
                  Thành viên tham gia
                </Divider>
                <Space wrap>
                  {detail.members.map((m, idx) => (
                    <Tag key={`${m.fullName}-${idx}`}>
                      {m.fullName} — {NHAN_VAI_TRO_TV[m.role] || m.role}
                    </Tag>
                  ))}
                </Space>
              </>
            )}

            {detail.expectedProducts?.length > 0 && (
              <>
                <Divider orientation="left" plain>
                  Sản phẩm dự kiến
                </Divider>
                <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
                  {detail.expectedProducts.map((p, idx) => (
                    <li key={`${p.name}-${idx}`}>
                      <Text strong>{p.name}</Text>
                      {p.quantity ? ` (${p.quantity})` : ''}
                      {p.quality ? ` — ${p.quality}` : ''}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        ) : null}
      </Modal>
    </Layout>
  );
};

export default PublicProjectsPage;
