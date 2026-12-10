import React, { useState } from 'react';
import {
  Alert,
  Button,
  Col,
  Modal,
  Result,
  Row,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  InboxOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import {
  downloadStaffImportTemplate,
  importStaffsExcel,
  type StaffImportPreviewItem,
  type StaffImportResult,
  type StaffImportRowError,
} from '@/services/api/staffs';

const { Dragger } = Upload;
const { Text } = Typography;

interface ImportStaffModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ImportStaffModal: React.FC<ImportStaffModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [checkResult, setCheckResult] = useState<StaffImportResult | null>(null);
  const [importedDoneCount, setImportedDoneCount] = useState<number | null>(null);

  const datLaiTrangThai = () => {
    setSelectedFile(null);
    setCheckResult(null);
    setImportedDoneCount(null);
    setChecking(false);
    setImporting(false);
  };

  const dongModal = () => {
    datLaiTrangThai();
    onClose();
  };

  const taiFileMau = async () => {
    setDownloadingTemplate(true);
    try {
      await downloadStaffImportTemplate();
      message.success('Đã tải file mẫu Excel.');
    } catch (e: any) {
      message.error(e?.message || 'Không thể tải file mẫu.');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  /** Tự động chạy dryRun để kiểm tra trùng mã/email và thông báo dòng lỗi ngay khi chọn file */
  const kiemTraFile = async (file: File) => {
    setSelectedFile(file);
    setCheckResult(null);
    setImportedDoneCount(null);
    setChecking(true);
    try {
      const res = await importStaffsExcel(file, { dryRun: true });
      if (res?.data) {
        setCheckResult(res.data);
      }
    } catch (e: any) {
      message.error(e?.message || 'Không thể đọc file Excel.');
      setSelectedFile(null);
    } finally {
      setChecking(false);
    }
  };

  const thucHienImport = async (skipInvalid: boolean) => {
    if (!selectedFile) return;
    setImporting(true);
    try {
      const res = await importStaffsExcel(selectedFile, {
        dryRun: false,
        skipInvalid,
      });
      const count = res?.data?.importedCount ?? 0;
      if (count > 0) {
        setImportedDoneCount(count);
        message.success(`Đã import thành công ${count} nhân sự.`);
        onSuccess();
      } else {
        setCheckResult(res?.data || null);
        message.warning(res?.message || 'Chưa có dữ liệu nào được import.');
      }
    } catch (e: any) {
      message.error(e?.message || 'Import thất bại.');
    } finally {
      setImporting(false);
    }
  };

  const errorColumns: ColumnsType<StaffImportRowError> = [
    {
      title: 'Dòng',
      dataIndex: 'row',
      width: 72,
      align: 'center',
      render: (r: number) => <Tag color="red">Dòng {r}</Tag>,
    },
    {
      title: 'Mã NV',
      dataIndex: 'staffCode',
      width: 120,
      render: (v: string) => v || <Text type="secondary">(trống)</Text>,
    },
    {
      title: 'Họ tên',
      dataIndex: 'fullName',
      width: 170,
      ellipsis: true,
      render: (v: string) => v || <Text type="secondary">(trống)</Text>,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      width: 180,
      ellipsis: true,
      render: (v: string) => v || '—',
    },
    {
      title: 'Chi tiết lỗi',
      dataIndex: 'messages',
      render: (msgs: string[]) => (
        <ul style={{ margin: 0, paddingLeft: 18, color: '#cf1322' }}>
          {msgs.map((m, idx) => (
            <li key={idx}>{m}</li>
          ))}
        </ul>
      ),
    },
  ];

  const previewColumns: ColumnsType<StaffImportPreviewItem> = [
    {
      title: 'Dòng',
      dataIndex: 'row',
      width: 72,
      align: 'center',
      render: (r: number) => <Tag color="green">Dòng {r}</Tag>,
    },
    { title: 'Mã NV', dataIndex: 'staffCode', width: 120 },
    { title: 'Họ và tên', dataIndex: 'fullName', width: 180, ellipsis: true },
    { title: 'Email', dataIndex: 'email', width: 190, ellipsis: true, render: (v) => v || '—' },
    { title: 'Điện thoại', dataIndex: 'phone', width: 120, render: (v) => v || '—' },
    {
      title: 'Đơn vị',
      dataIndex: 'departmentName',
      ellipsis: true,
      render: (v) => v || '—',
    },
  ];

  const renderFooter = () => {
    if (importedDoneCount !== null) {
      return [
        <Button key="more" onClick={datLaiTrangThai}>
          Import file khác
        </Button>,
        <Button key="done" type="primary" onClick={dongModal}>
          Đóng
        </Button>,
      ];
    }

    const validCount = checkResult?.validCount ?? 0;
    const errorCount = checkResult?.errorCount ?? 0;

    return [
      <Button key="cancel" onClick={dongModal} disabled={importing}>
        Đóng
      </Button>,
      checkResult && validCount > 0 && errorCount > 0 ? (
        <Button
          key="import-valid"
          type="primary"
          icon={<UploadOutlined />}
          loading={importing}
          onClick={() => thucHienImport(true)}
        >
          Bỏ qua {errorCount} dòng lỗi, import {validCount} dòng hợp lệ
        </Button>
      ) : (
        <Button
          key="import-all"
          type="primary"
          icon={<UploadOutlined />}
          loading={importing}
          disabled={!checkResult || validCount === 0 || errorCount > 0}
          onClick={() => thucHienImport(false)}
        >
          {validCount > 0
            ? `Xác nhận Import (${validCount} nhân sự)`
            : 'Xác nhận Import'}
        </Button>
      ),
    ];
  };

  return (
    <Modal
      open={open}
      onCancel={dongModal}
      title={
        <Space>
          <FileExcelOutlined style={{ color: '#217346' }} />
          <span>Import danh sách nhân sự từ Excel</span>
        </Space>
      }
      width={920}
      footer={renderFooter()}
      destroyOnClose
    >
      {importedDoneCount !== null ? (
        <Result
          status="success"
          title={`Đã import thành công ${importedDoneCount} nhân sự`}
          subTitle="Danh sách hồ sơ nhân sự đã được tự động cập nhật."
        />
      ) : (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="Hướng dẫn chuẩn bị file Excel"
            description={
              <Space direction="vertical" size={6} style={{ width: '100%' }}>
                <div>
                  • Sử dụng đúng file mẫu (cột bắt buộc: <b>Mã nhân viên (*)</b> và{' '}
                  <b>Họ và tên (*)</b>). Hệ thống tự động kiểm tra trùng mã nhân viên và email
                  trong file lẫn trong cơ sở dữ liệu.
                </div>
                <div>
                  • File mẫu có kèm sheet <b>DanhMucDonVi</b> để tra cứu chính xác mã/tên đơn vị.
                </div>
                <div style={{ marginTop: 4 }}>
                  <Button
                    icon={<DownloadOutlined />}
                    loading={downloadingTemplate}
                    onClick={taiFileMau}
                  >
                    Tải file mẫu Excel (.xlsx)
                  </Button>
                </div>
              </Space>
            }
          />

          <Dragger
            accept=".xlsx,.xls"
            maxCount={1}
            showUploadList={false}
            disabled={checking || importing}
            beforeUpload={(file) => {
              const name = file.name.toLowerCase();
              if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
                message.error('Chỉ chấp nhận file Excel (.xlsx, .xls).');
                return Upload.LIST_IGNORE;
              }
              if (file.size > 10 * 1024 * 1024) {
                message.error('Dung lượng file không được vượt quá 10MB.');
                return Upload.LIST_IGNORE;
              }
              void kiemTraFile(file);
              return false;
            }}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined style={{ color: '#217346' }} />
            </p>
            <p className="ant-upload-text">
              {selectedFile
                ? `Đã chọn: ${selectedFile.name} (nhấp hoặc kéo thả để chọn file khác)`
                : 'Nhấp hoặc kéo thả file Excel (.xlsx, .xls) vào đây để kiểm tra'}
            </p>
            <p className="ant-upload-hint">
              {checking
                ? 'Đang kiểm tra dữ liệu từng dòng...'
                : 'Hệ thống sẽ kiểm tra lỗi trước khi lưu vào cơ sở dữ liệu (tối đa 10MB).'}
            </p>
          </Dragger>

          {checkResult && (
            <>
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic title="Tổng số dòng dữ liệu" value={checkResult.totalRows} />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="Dòng hợp lệ"
                    value={checkResult.validCount}
                    valueStyle={{ color: '#389e0d' }}
                    prefix={<CheckCircleOutlined />}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="Dòng có lỗi"
                    value={checkResult.errorCount}
                    valueStyle={{
                      color: checkResult.errorCount > 0 ? '#cf1322' : '#8c8c8c',
                    }}
                    prefix={<CloseCircleOutlined />}
                  />
                </Col>
              </Row>

              {checkResult.errorCount > 0 ? (
                <Alert
                  type="error"
                  showIcon
                  message={`Phát hiện ${checkResult.errorCount} dòng dữ liệu không hợp lệ`}
                  description={
                    checkResult.validCount > 0
                      ? 'Bạn có thể sửa file Excel và tải lại, hoặc chọn bỏ qua các dòng lỗi để import trước các dòng hợp lệ.'
                      : 'Vui lòng sửa các lỗi bên dưới trong file Excel rồi tải lại.'
                  }
                />
              ) : (
                <Alert
                  type="success"
                  showIcon
                  message={`Tất cả ${checkResult.validCount} dòng đều hợp lệ và sẵn sàng import!`}
                />
              )}

              <Tabs
                defaultActiveKey={checkResult.errorCount > 0 ? 'errors' : 'preview'}
                items={[
                  ...(checkResult.errorCount > 0
                    ? [
                        {
                          key: 'errors',
                          label: (
                            <span style={{ color: '#cf1322' }}>
                              Danh sách dòng lỗi ({checkResult.errorCount})
                            </span>
                          ),
                          children: (
                            <Table<StaffImportRowError>
                              rowKey="row"
                              size="small"
                              columns={errorColumns}
                              dataSource={checkResult.errors}
                              pagination={{ pageSize: 8, showSizeChanger: false }}
                              scroll={{ x: 760 }}
                            />
                          ),
                        },
                      ]
                    : []),
                  {
                    key: 'preview',
                    label: `Dữ liệu hợp lệ (${checkResult.validCount})`,
                    children: (
                      <Table<StaffImportPreviewItem>
                        rowKey="row"
                        size="small"
                        columns={previewColumns}
                        dataSource={checkResult.preview}
                        pagination={{ pageSize: 8, showSizeChanger: false }}
                        scroll={{ x: 720 }}
                      />
                    ),
                  },
                ]}
              />
            </>
          )}
        </Space>
      )}
    </Modal>
  );
};

export default ImportStaffModal;
