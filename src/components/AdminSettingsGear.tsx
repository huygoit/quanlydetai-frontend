/**
 * Icon bánh răng góc phải header — menu Hệ thống (ẩn khỏi top nav).
 */
import {
  AppstoreOutlined,
  BankOutlined,
  CrownOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
  FileWordOutlined,
  KeyOutlined,
  SettingOutlined,
  UserOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { history, useAccess } from '@umijs/max';
import { Dropdown, Tooltip } from 'antd';
import type { MenuProps } from 'antd';

const AdminSettingsGear: React.FC = () => {
  const access = useAccess();

  if (!access.canViewAdmin) return null;

  const nhomNguoiDung: MenuProps['items'] = [
    access.canViewUsers && {
      key: '/admin/users',
      icon: <UserOutlined />,
      label: 'Quản lý người dùng',
    },
    access.canViewRoles && {
      key: '/admin/iam/roles',
      icon: <CrownOutlined />,
      label: 'Vai trò',
    },
    access.canViewPermissions && {
      key: '/admin/iam/permissions',
      icon: <KeyOutlined />,
      label: 'Quyền',
    },
    access.canViewUsers && {
      key: '/admin/iam/user-roles',
      icon: <UserSwitchOutlined />,
      label: 'Gán vai trò người dùng',
    },
  ].filter(Boolean) as MenuProps['items'];

  const nhomCauHinh: MenuProps['items'] = [
    access.canViewCatalog && {
      key: '/admin/catalog',
      icon: <AppstoreOutlined />,
      label: 'Danh mục hệ thống',
    },
    {
      key: '/admin/audit-log',
      icon: <FileSearchOutlined />,
      label: 'Nhật ký hệ thống',
    },
    access.isSuperAdmin && {
      key: '/admin/backup',
      icon: <DatabaseOutlined />,
      label: 'Sao lưu dữ liệu',
    },
    access.canViewSchoolProfile && {
      key: '/admin/school-profile',
      icon: <BankOutlined />,
      label: 'Profile trường',
    },
    access.canViewContractTemplates && {
      key: '/admin/config',
      icon: <FileWordOutlined />,
      label: 'Mẫu biểu mẫu DOCX',
    },
  ].filter(Boolean) as MenuProps['items'];

  const items: MenuProps['items'] = [
    { key: 'header', label: 'Hệ thống', disabled: true },
    { type: 'divider' },
    ...(nhomNguoiDung || []),
    ...(nhomNguoiDung?.length && nhomCauHinh?.length
      ? [{ type: 'divider' as const }]
      : []),
    ...(nhomCauHinh || []),
  ];

  return (
    <Dropdown
      menu={{
        items,
        onClick: ({ key }) => {
          if (key.startsWith('/')) history.push(key);
        },
      }}
      placement="bottomRight"
      trigger={['click']}
    >
      <Tooltip title="Hệ thống">
        <span
          className="khcn-admin-gear"
          role="button"
          tabIndex={0}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 32,
            height: 32,
            marginRight: 4,
            cursor: 'pointer',
            color: '#fff',
            fontSize: 18,
            borderRadius: 6,
          }}
        >
          <SettingOutlined />
        </span>
      </Tooltip>
    </Dropdown>
  );
};

export default AdminSettingsGear;
