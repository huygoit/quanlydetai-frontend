import React, { useEffect, useRef, useState } from 'react';
import {
  PageContainer,
  ProTable,
  ModalForm,
  ProFormText,
  ProFormSelect,
  ProFormDatePicker,
  ProFormTextArea,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import { Button, Popconfirm, Space, Tag, Typography, message, Row, Col } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useAccess } from '@umijs/max';
import dayjs from 'dayjs';
import {
  createStudent,
  deleteStudent,
  queryStudents,
  updateStudent,
  type StudentFormPayload,
  type StudentItem,
} from '@/services/api/students';
import { get } from '@/services/request';

const { Text } = Typography;

interface DepartmentOption {
  label: string;
  value: number;
}

const AdminStudentsPage: React.FC = () => {
  const access = useAccess();
  const actionRef = useRef<ActionType>();
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentItem | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await get<Array<{ id: number; name: string }>>('/api/admin/departments', {
          page: 1,
          perPage: 200,
        });
        const list = Array.isArray(res?.data) ? res.data : [];
        setDepartments(list.map((d) => ({ label: d.name, value: d.id })));
      } catch {
        // Bỏ qua nếu không tải được danh mục đơn vị
      }
    })();
  }, []);

  const handleDelete = async (record: StudentItem) => {
    try {
      const res = await deleteStudent(record.id);
      if (res.success) {
        message.success('Đã xóa hồ sơ sinh viên');
        actionRef.current?.reload();
      } else {
        message.error(res.message || 'Không thể xóa sinh viên');
      }
    } catch {
      message.error('Lỗi khi xóa sinh viên');
    }
  };

  const columns: ProColumns<StudentItem>[] = [
    {
      title: 'Mã SV',
      dataIndex: 'studentCode',
      width: 120,
      copyable: true,
      hideInSearch: true,
      render: (_, r) => <Text code>{r.studentCode}</Text>,
    },
    {
      title: 'Từ khóa',
      dataIndex: 'keyword',
      hideInTable: true,
      fieldProps: {
        placeholder: 'Mã SV, họ tên, lớp, ngành, email, SĐT...',
      },
    },
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      width: 190,
      hideInSearch: true,
      render: (_, r) => <Text strong>{r.fullName}</Text>,
    },
    {
      title: 'Giới tính',
      dataIndex: 'gender',
      width: 85,
      hideInSearch: true,
      render: (_, r) => r.gender || '—',
    },
    {
      title: 'Ngày sinh',
      dataIndex: 'dateOfBirth',
      width: 105,
      hideInSearch: true,
      render: (_, r) => (r.dateOfBirth ? dayjs(r.dateOfBirth).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Lớp / Khóa',
      dataIndex: 'className',
      width: 150,
      hideInSearch: true,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span>{r.className || r.classCode || '—'}</span>
          {r.courseName && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.courseName}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Khoa / Đơn vị',
      dataIndex: 'departmentId',
      width: 190,
      valueType: 'select',
      fieldProps: {
        showSearch: true,
        options: departments,
        placeholder: 'Lọc theo khoa/đơn vị',
      },
      render: (_, r) => r.departmentName || r.majorName || '—',
    },
    {
      title: 'Email',
      dataIndex: 'schoolEmail',
      width: 210,
      hideInSearch: true,
      ellipsis: true,
      render: (_, r) => r.schoolEmail || r.personalEmail || '—',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 115,
      valueType: 'select',
      valueEnum: {
        'Đang học': { text: 'Đang học', status: 'Success' },
        'Bảo lưu': { text: 'Bảo lưu', status: 'Warning' },
        'Đã tốt nghiệp': { text: 'Đã tốt nghiệp', status: 'Default' },
        'Thôi học': { text: 'Thôi học', status: 'Error' },
      },
      render: (_, r) =>
        r.status ? (
          <Tag color={r.status === 'Đang học' ? 'green' : 'default'}>{r.status}</Tag>
        ) : (
          '—'
        ),
    },
    {
      title: 'Thao tác',
      valueType: 'option',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          {access.canUpdatePersonalProfile !== false && (
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                setEditing(record);
                setModalOpen(true);
              }}
            >
              Sửa
            </Button>
          )}
          {access.canUpdatePersonalProfile !== false && (
            <Popconfirm
              title={`Xóa hồ sơ sinh viên ${record.fullName}?`}
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={() => void handleDelete(record)}
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                Xóa
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <PageContainer title="Hồ sơ sinh viên">
      <ProTable<StudentItem>
        headerTitle="Danh sách hồ sơ sinh viên"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        scroll={{ x: 1200 }}
        toolBarRender={() => [
          <Button
            key="add"
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            Thêm sinh viên
          </Button>,
        ]}
        request={async (params) => {
          const res = await queryStudents({
            page: params.current,
            perPage: params.pageSize,
            keyword: params.keyword,
            departmentId: params.departmentId,
            status: params.status,
          });
          return {
            data: res.data || [],
            total: res.meta?.total || 0,
            success: !!res.success,
          };
        }}
        pagination={{
          defaultPageSize: 20,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) =>
            `Đang xem ${range[0]}-${range[1]} trên tổng ${total} sinh viên`,
        }}
        search={{ labelWidth: 'auto', defaultCollapsed: false }}
      />

      <ModalForm<StudentFormPayload>
        title={editing ? `Cập nhật sinh viên: ${editing.studentCode}` : 'Thêm hồ sơ sinh viên'}
        open={modalOpen}
        onOpenChange={setModalOpen}
        width={720}
        modalProps={{ destroyOnClose: true, maskClosable: false }}
        initialValues={
          editing
            ? {
                ...editing,
                dateOfBirth: editing.dateOfBirth ? dayjs(editing.dateOfBirth) : undefined,
              }
            : { status: 'Đang học' }
        }
        onFinish={async (values) => {
          const payload: StudentFormPayload = {
            ...values,
            dateOfBirth: values.dateOfBirth
              ? dayjs(values.dateOfBirth).format('YYYY-MM-DD')
              : null,
          };
          try {
            const res = editing
              ? await updateStudent(editing.id, payload)
              : await createStudent(payload);
            if (res.success) {
              message.success(
                editing
                  ? 'Đã cập nhật hồ sơ sinh viên'
                  : 'Đã thêm hồ sơ sinh viên (tự tạo tài khoản đăng nhập mật khẩu 123456789)',
              );
              actionRef.current?.reload();
              return true;
            }
            message.error(res.message || 'Lưu hồ sơ sinh viên thất bại');
            return false;
          } catch {
            message.error('Lỗi kết nối khi lưu hồ sơ sinh viên');
            return false;
          }
        }}
      >
        <Row gutter={16}>
          <Col span={12}>
            <ProFormText
              name="studentCode"
              label="Mã sinh viên"
              placeholder="VD: 3120102001"
              rules={[{ required: true, message: 'Vui lòng nhập mã sinh viên' }]}
            />
          </Col>
          <Col span={12}>
            <ProFormText
              name="fullName"
              label="Họ và tên"
              placeholder="Nhập họ tên sinh viên"
              rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
            />
          </Col>
          <Col span={8}>
            <ProFormSelect
              name="gender"
              label="Giới tính"
              options={[
                { label: 'Nam', value: 'Nam' },
                { label: 'Nữ', value: 'Nữ' },
                { label: 'Khác', value: 'Khác' },
              ]}
            />
          </Col>
          <Col span={8}>
            <ProFormDatePicker
              name="dateOfBirth"
              label="Ngày sinh"
              fieldProps={{ format: 'DD/MM/YYYY', style: { width: '100%' } }}
            />
          </Col>
          <Col span={8}>
            <ProFormSelect
              name="status"
              label="Trạng thái"
              options={[
                { label: 'Đang học', value: 'Đang học' },
                { label: 'Bảo lưu', value: 'Bảo lưu' },
                { label: 'Đã tốt nghiệp', value: 'Đã tốt nghiệp' },
                { label: 'Thôi học', value: 'Thôi học' },
              ]}
            />
          </Col>
          <Col span={12}>
            <ProFormSelect
              name="departmentId"
              label="Khoa / Đơn vị"
              showSearch
              options={departments}
            />
          </Col>
          <Col span={12}>
            <ProFormText name="majorName" label="Ngành học" placeholder="VD: Công nghệ thông tin" />
          </Col>
          <Col span={12}>
            <ProFormText name="className" label="Lớp sinh hoạt" placeholder="VD: 22CNTT1" />
          </Col>
          <Col span={12}>
            <ProFormText name="courseName" label="Khóa học" placeholder="VD: Khóa 2022 - 2026" />
          </Col>
          <Col span={12}>
            <ProFormText
              name="schoolEmail"
              label="Email trường"
              placeholder="sinhvien@ued.udn.vn"
            />
          </Col>
          <Col span={12}>
            <ProFormText
              name="personalEmail"
              label="Email cá nhân"
              placeholder="email@gmail.com"
            />
          </Col>
          <Col span={12}>
            <ProFormText name="phone" label="Số điện thoại" />
          </Col>
          <Col span={12}>
            <ProFormText name="identityNumber" label="CCCD / CMND" />
          </Col>
          <Col span={24}>
            <ProFormTextArea name="note" label="Ghi chú" fieldProps={{ rows: 2 }} />
          </Col>
        </Row>
      </ModalForm>
    </PageContainer>
  );
};

export default AdminStudentsPage;
