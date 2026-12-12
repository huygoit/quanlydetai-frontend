/**
 * Danh sách yêu cầu mua sắm — PKH (MS_CHO_PKH) và CSVC (MS_CHO_CSVC).
 * Thông báo → /projects/procurements?id= → mở sheet xem / xử lý.
 */
import {
  NHAN_LOAI_MUA,
  NHAN_MS,
  nhanMuc,
} from '@/constants/module56';
import {
  csvcMuaSam,
  dsMuaSamInbox,
  pkhMuaSam,
  type PhieuMua,
  type TepModule56,
} from '@/services/api/module56';
import { formatVnd } from '@/utils/format';
import { resolvePublicAssetUrl } from '@/utils/publicAssetUrl';
import {
  CheckOutlined,
  DeleteOutlined,
  EyeOutlined,
  PaperClipOutlined,
  RollbackOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import type { ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { history, useAccess, useLocation } from '@umijs/max';
import {
  Alert,
  Button,
  DatePicker,
  Descriptions,
  Drawer,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChonTep } from '@/pages/projects/execution/ChonTep';

const { Text } = Typography;
const { TextArea } = Input;

function bao(e: any) {
  return e?.data?.message || e?.message || 'Thất bại';
}

const ProcurementsInboxPage: React.FC = () => {
  const access = useAccess();
  const { search, pathname } = useLocation();
  const isPkh = !!access.canContractManage;
  const isCsvc = !!access.canHandleProcurement;

  const defaultStatus = isPkh && !isCsvc ? 'MS_CHO_PKH' : isCsvc && !isPkh ? 'MS_CHO_CSVC' : 'MS_CHO_PKH';
  const [status, setStatus] = useState(defaultStatus);
  const [rows, setRows] = useState<PhieuMua[]>([]);
  const [loading, setLoading] = useState(false);
  const [xem, setXem] = useState<PhieuMua | null>(null);
  const [acting, setActing] = useState(false);

  // CSVC — cung ứng
  const [method, setMethod] = useState<'MUA_TRUC_TIEP' | 'DAU_THAU'>('MUA_TRUC_TIEP');
  const [ngayNhan, setNgayNhan] = useState<Dayjs | null>(dayjs());
  const [tepChungTu, setTepChungTu] = useState<TepModule56[]>([]);
  const [cungUngOpen, setCungUngOpen] = useState(false);
  const [cungUngPhieu, setCungUngPhieu] = useState<PhieuMua | null>(null);

  // PKH — trả bổ sung
  const [bsOpen, setBsOpen] = useState(false);
  const [bsNote, setBsNote] = useState('');

  const daMoTuUrl = useRef(false);

  const tabOptions = useMemo(() => {
    const opts: { label: string; value: string }[] = [];
    if (isPkh) opts.push({ label: 'Chờ PKH', value: 'MS_CHO_PKH' });
    if (isCsvc) opts.push({ label: 'Chờ CSVC', value: 'MS_CHO_CSVC' });
    if (isPkh) {
      opts.push(
        { label: 'Cần bổ sung', value: 'MS_BS' },
        { label: 'Chờ CSVC', value: 'MS_CHO_CSVC' },
      );
    }
    // Tránh trùng «Chờ CSVC» khi vừa PKH vừa CSVC
    const seen = new Set<string>();
    const unique = opts.filter((o) => {
      if (seen.has(o.value)) return false;
      seen.add(o.value);
      return true;
    });
    unique.push(
      { label: 'Đã ghi sổ', value: 'MS_DONE' },
      { label: 'Tất cả', value: 'ALL' },
    );
    return unique;
  }, [isPkh, isCsvc]);

  const tai = useCallback(async (st: string) => {
    setLoading(true);
    try {
      const res = await dsMuaSamInbox(st ? { status: st } : undefined);
      setRows(res.data || []);
      return res.data || [];
    } catch (e: any) {
      message.error(bao(e));
      setRows([]);
      return [] as PhieuMua[];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void tai(status);
    daMoTuUrl.current = false;
  }, [status, tai]);

  // Thông báo → ?id= → mở sheet xem
  useEffect(() => {
    if (daMoTuUrl.current) return;
    const id = Number(new URLSearchParams(search).get('id') || 0);
    if (!id) return;
    void tai(status).then((list) => {
      let hit = list.find((x) => x.id === id) || null;
      // Không thấy trong tab hiện tại → thử ALL
      const mo = async () => {
        if (!hit) {
          const all = await tai('ALL');
          hit = all.find((x) => x.id === id) || null;
          if (hit) setStatus('ALL');
        }
        if (!hit) {
          message.warning('Không tìm thấy yêu cầu mua sắm (có thể đã xử lý).');
          return;
        }
        daMoTuUrl.current = true;
        setXem(hit);
        const q = new URLSearchParams(search);
        q.delete('id');
        const qs = q.toString();
        history.replace(`${pathname}${qs ? `?${qs}` : ''}`);
      };
      void mo();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  if (!access.canViewProcurementInbox) {
    return (
      <PageContainer title="Danh sách yêu cầu mua sắm">
        <Alert
          type="error"
          showIcon
          message="Không có quyền xem danh sách yêu cầu mua sắm."
        />
      </PageContainer>
    );
  }

  const moCungUng = (r: PhieuMua) => {
    setCungUngPhieu(r);
    setMethod('MUA_TRUC_TIEP');
    setNgayNhan(dayjs());
    setTepChungTu([]);
    setCungUngOpen(true);
  };

  const xacNhanCungUng = async () => {
    if (!cungUngPhieu) return;
    if (method === 'MUA_TRUC_TIEP' && !ngayNhan) {
      message.warning('Nhập ngày nhận hàng');
      return;
    }
    setActing(true);
    try {
      await csvcMuaSam(cungUngPhieu.id, {
        action: 'supply',
        method,
        receivedAt: ngayNhan ? ngayNhan.format('YYYY-MM-DD') : undefined,
        attachments: tepChungTu.length ? tepChungTu : undefined,
      });
      message.success(
        method === 'MUA_TRUC_TIEP'
          ? 'Đã cung ứng — chuyển Phòng Kế hoạch - Tài chính'
          : 'Đã cung ứng — chờ CNNV xác nhận nhận hàng',
      );
      setCungUngOpen(false);
      setCungUngPhieu(null);
      setXem(null);
      await tai(status);
    } catch (e: any) {
      message.error(bao(e));
    } finally {
      setActing(false);
    }
  };

  const dongYPkh = () => {
    if (!xem) return;
    Modal.confirm({
      title: 'Đồng ý hồ sơ mua sắm?',
      content: 'Hồ sơ sẽ chuyển CSVC xử lý cung ứng.',
      okText: 'Đồng ý',
      cancelText: 'Hủy',
      onOk: async () => {
        setActing(true);
        try {
          await pkhMuaSam(xem.id, { action: 'accept' });
          message.success('Đã chuyển CSVC');
          setXem(null);
          await tai(status);
        } catch (e: any) {
          message.error(bao(e));
          return Promise.reject();
        } finally {
          setActing(false);
        }
      },
    });
  };

  const guiBoSungPkh = async () => {
    if (!xem) return;
    if (bsNote.trim().length < 5) {
      message.warning('Nhập lý do yêu cầu bổ sung (tối thiểu 5 ký tự)');
      return;
    }
    setActing(true);
    try {
      await pkhMuaSam(xem.id, { action: 'return', reason: bsNote.trim() });
      message.success('Đã yêu cầu bổ sung — đã thông báo chủ nhiệm');
      setBsOpen(false);
      setBsNote('');
      setXem(null);
      await tai(status);
    } catch (e: any) {
      message.error(bao(e));
    } finally {
      setActing(false);
    }
  };

  const columns: ProColumns<PhieuMua>[] = [
    {
      title: 'Mã hợp đồng',
      width: 140,
      render: (_, r) => (
        <Text strong>{r.contractNo || r.outlineCode || '—'}</Text>
      ),
    },
    {
      title: 'Tên nhiệm vụ',
      ellipsis: true,
      render: (_, r) => r.outlineTitle || '—',
    },
    {
      title: 'Loại vật tư',
      width: 120,
      render: (_, r) =>
        NHAN_LOAI_MUA[r.kind as keyof typeof NHAN_LOAI_MUA] || r.kind,
    },
    {
      title: 'Khoản chi',
      width: 160,
      render: (_, r) => nhanMuc(r.lineCode) || r.lineCode,
    },
    {
      title: 'Thành tiền',
      width: 180,
      align: 'right',
      render: (_, r) => (
        <Space size={6} wrap>
          <Text strong>{formatVnd(r.totalAmount)}</Text>
          {r.overBudget ? (
            <Tag color="error" style={{ marginInlineEnd: 0 }}>
              Vượt dư
            </Tag>
          ) : null}
        </Space>
      ),
    },
    {
      title: 'Lý do',
      ellipsis: true,
      dataIndex: 'purpose',
    },
    {
      title: 'Trạng thái',
      width: 130,
      render: (_, r) => <Tag>{NHAN_MS[r.status] || r.status}</Tag>,
    },
    {
      title: 'Thao tác',
      valueType: 'option',
      width: 220,
      render: (_, r) => {
        const xuLyPkh = isPkh && r.status === 'MS_CHO_PKH';
        const xuLyCsvc = isCsvc && r.status === 'MS_CHO_CSVC';
        return (
          <Space>
            <a onClick={() => setXem(r)}>
              <EyeOutlined /> {xuLyPkh || xuLyCsvc ? 'Xử lý' : 'Xem'}
            </a>
            {xuLyCsvc && (
              <a onClick={() => moCungUng(r)}>
                <CheckOutlined /> Đã cung ứng
              </a>
            )}
          </Space>
        );
      },
    },
  ];

  const subTitle = (() => {
    if (isPkh && isCsvc) return 'Phòng Khoa học thẩm định · CSVC cung ứng';
    if (isPkh) return 'Phòng Khoa học — thẩm định hồ sơ mua sắm';
    return 'CSVC — tiếp nhận và cung ứng vật tư / thiết bị';
  })();

  return (
    <PageContainer
      title={
        <Space>
          <ShoppingCartOutlined />
          <span>Danh sách yêu cầu mua sắm</span>
        </Space>
      }
      subTitle={subTitle}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <Segmented
          value={status}
          options={tabOptions}
          onChange={(v) => setStatus(String(v))}
        />
      </div>

      <ProTable<PhieuMua>
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={rows}
        search={false}
        options={{ reload: () => void tai(status) }}
        pagination={{ pageSize: 10 }}
        locale={{ emptyText: 'Không có yêu cầu mua sắm' }}
      />

      <Drawer
        title={
          <Space>
            <EyeOutlined />
            <span>Chi tiết yêu cầu mua sắm</span>
            {xem ? <Tag>{NHAN_MS[xem.status] || xem.status}</Tag> : null}
          </Space>
        }
        open={!!xem}
        onClose={() => setXem(null)}
        width={720}
        maskClosable={false}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setXem(null)}>Đóng</Button>
            {isPkh && xem?.status === 'MS_CHO_PKH' && (
              <>
                <Button
                  icon={<RollbackOutlined />}
                  onClick={() => {
                    setBsNote('');
                    setBsOpen(true);
                  }}
                >
                  Yêu cầu bổ sung
                </Button>
                <Button
                  type="primary"
                  icon={<CheckOutlined />}
                  loading={acting}
                  onClick={dongYPkh}
                >
                  Đồng ý
                </Button>
              </>
            )}
            {isCsvc && xem?.status === 'MS_CHO_CSVC' && (
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => moCungUng(xem)}
              >
                Đã cung ứng
              </Button>
            )}
          </div>
        }
      >
        {xem && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Mã hợp đồng">
                {xem.contractNo || xem.outlineCode || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Tên nhiệm vụ">
                {xem.outlineTitle || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Loại vật tư">
                {NHAN_LOAI_MUA[xem.kind as keyof typeof NHAN_LOAI_MUA] ||
                  xem.kind}
              </Descriptions.Item>
              <Descriptions.Item label="Khoản chi">
                {nhanMuc(xem.lineCode) || xem.lineCode}
              </Descriptions.Item>
              <Descriptions.Item label="Thành tiền">
                <Text strong>{formatVnd(xem.totalAmount)}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Lý do / mục đích">
                {xem.purpose || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Cần trước ngày">
                {xem.neededBy || '—'}
              </Descriptions.Item>
              {xem.returnReason && (
                <Descriptions.Item label="Lý do trả / từ chối">
                  {xem.returnReason}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Table
              size="small"
              rowKey={(_, i) => String(i)}
              pagination={false}
              dataSource={xem.items || []}
              columns={[
                { title: 'Tên hàng', dataIndex: 'name' },
                { title: 'ĐVT', dataIndex: 'unit', width: 80 },
                { title: 'SL', dataIndex: 'qty', width: 70 },
                {
                  title: 'Đơn giá',
                  width: 110,
                  render: (_, it) => formatVnd(it.unitPrice),
                },
                {
                  title: 'Thành tiền',
                  width: 120,
                  render: (_, it) => formatVnd(it.amount),
                },
              ]}
            />

            {(xem.attachments || []).length > 0 && (
              <Space direction="vertical" size={4}>
                <Text strong>Minh chứng</Text>
                {xem.attachments.map((t, i) => (
                  <a
                    key={`${t.fileUrl}-${i}`}
                    href={resolvePublicAssetUrl(t.fileUrl)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <PaperClipOutlined /> {t.fileName || `File ${i + 1}`}
                  </a>
                ))}
              </Space>
            )}
          </Space>
        )}
      </Drawer>

      <Modal
        title="Yêu cầu bổ sung hồ sơ mua sắm"
        open={bsOpen}
        onCancel={() => setBsOpen(false)}
        okText="Gửi yêu cầu"
        cancelText="Hủy"
        okButtonProps={{ loading: acting }}
        onOk={() => void guiBoSungPkh()}
        destroyOnClose
      >
        <Form layout="vertical">
          <Form.Item label="Lý do / nội dung cần bổ sung" required>
            <TextArea
              rows={4}
              value={bsNote}
              onChange={(e) => setBsNote(e.target.value)}
              placeholder="Ghi rõ hồ sơ / chứng từ cần bổ sung…"
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Xác nhận đã cung ứng"
        open={cungUngOpen}
        onCancel={() => setCungUngOpen(false)}
        okText="Xác nhận"
        cancelText="Hủy"
        okButtonProps={{ loading: acting }}
        onOk={() => void xacNhanCungUng()}
        destroyOnClose
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          message={
            method === 'MUA_TRUC_TIEP'
              ? 'Mua trực tiếp: nhập ngày nhận hàng + chứng từ → chuyển Phòng Kế hoạch - Tài chính.'
              : 'Đấu thầu: sau cung ứng, chủ nhiệm xác nhận nhận hàng rồi mới sang KH-TC.'
          }
        />
        <Form layout="vertical">
          <Form.Item label="Hình thức cung ứng" required>
            <Select
              style={{ width: '100%' }}
              value={method}
              onChange={(v) => setMethod(v)}
              options={[
                { value: 'MUA_TRUC_TIEP', label: 'Đặt hàng / mua sắm trực tiếp' },
                { value: 'DAU_THAU', label: 'Đấu thầu' },
              ]}
            />
          </Form.Item>
          <Form.Item
            label="Ngày nhận hàng"
            required={method === 'MUA_TRUC_TIEP'}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              value={ngayNhan}
              onChange={(v) => setNgayNhan(v)}
              placeholder="dd/mm/yyyy"
            />
          </Form.Item>
          <Form.Item label="Chứng từ (hóa đơn / biên bản)">
            <ChonTep
              maxBytes={20 * 1024 * 1024}
              nhan="Tải chứng từ"
              onCo={(t) => setTepChungTu((prev) => [...prev, t])}
            />
            {tepChungTu.length > 0 && (
              <Space
                direction="vertical"
                size={4}
                style={{ marginTop: 8, width: '100%' }}
              >
                {tepChungTu.map((t, i) => (
                  <Space key={`${t.fileUrl}-${i}`}>
                    <PaperClipOutlined />
                    <a
                      href={resolvePublicAssetUrl(t.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t.fileName || `File ${i + 1}`}
                    </a>
                    <Button
                      type="link"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() =>
                        setTepChungTu((prev) =>
                          prev.filter((_, idx) => idx !== i),
                        )
                      }
                    />
                  </Space>
                ))}
              </Space>
            )}
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default ProcurementsInboxPage;
