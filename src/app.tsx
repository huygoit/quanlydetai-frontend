/**
 * Runtime Config - Umi Max
 * Theo specs/auth-login.md + specs/layout-branding.md
 */
import AdminSettingsGear from '@/components/AdminSettingsGear';
import NotificationBell from '@/components/NotificationBell';
import {
  logout as apiLogout,
  getCurrentUser,
  normalizePermissions,
} from '@/services/api/auth';
import type { UserRole } from '@/services/mock/homeMockService';
import { getToken, removeToken } from '@/services/request';
import {
  isAdminKeKhaiUser,
  isPersonalWorkspacePath,
} from '@/utils/adminKeKhai';
import { hasAnyPermission, PERM } from '@/utils/permission';
import { demDonDangKyChoXacNhan } from '@/services/api/proposalRegistrations';
import {
  ganMenuConKetQuaNckh,
  taiNhomGocMenuKqnc,
  taiSoLuongKqncTheoNhom,
  type ResearchOutputMenuRoot,
} from '@/utils/researchOutputMenu';
import * as allIcons from '@ant-design/icons';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { createIntl, ProConfigProvider } from '@ant-design/pro-components';
import viVNPro from '@ant-design/pro-provider/es/locale/vi_VN';
import type { RunTimeLayoutConfig } from '@umijs/max';
import { history, Link } from '@umijs/max';
import { Avatar, Badge, Button, ConfigProvider, Dropdown, message, Result, Space } from 'antd';
import viVN from 'antd/locale/vi_VN';
import './global.less';

/**
 * Chỉ tài khoản có quyền xem KQNC mới gọi API admin để dựng menu con /research-outputs.
 * NCV thường không có quyền publication.view → tránh gọi gây 403 (mirror access.canViewResearchOutputs).
 */
function coTheXemMenuKqnc(user?: { permissions?: string[] } | null): boolean {
  const perms = user?.permissions ?? [];
  if (perms.includes('*')) return true;
  if (isAdminKeKhaiUser(user as never)) return true;
  return hasAnyPermission(perms, [
    PERM.publication.view,
    PERM.profile.view_all,
  ]);
}

/** BGH / PKH mới được xem hàng chờ phê duyệt TM — TC-HC (contract_publish) không có. */
function coQuyenXemOutlineApprovals(perms: string[] | undefined): boolean {
  return hasAnyPermission(perms, [
    PERM.project.outline_approve,
    PERM.project.approve,
    PERM.project.selection_approve,
    PERM.project.review,
    PERM.project.selection_manage,
    PERM.project.defense_manage,
  ]);
}

/**
 * Lọc menu sau menu.request: ẩn mục unaccessible và ẩn riêng
 * /projects/outline-approvals khi user không có quyền BGH/PKH.
 * (menu.request của ProLayout có thể làm lộ mục dù access đã chặn)
 */
function locMenuTheoQuyen(menuData: any[], perms: string[] | undefined): any[] {
  const duocXemOa = coQuyenXemOutlineApprovals(perms);
  const loc = (items: any[]): any[] =>
    (items || [])
      .filter((it) => {
        if (it?.unaccessible) return false;
        if (it?.hideInMenu) return false;
        if (it?.path === '/projects/outline-approvals') return duocXemOa;
        return true;
      })
      .map((it) => {
        const kids = it.routes || it.children;
        if (!Array.isArray(kids) || !kids.length) return it;
        const next = loc(kids);
        return { ...it, routes: next, children: next };
      })
      .filter((it) => {
        const kids = it.routes || it.children;
        // Chỉ ẩn nhóm cha (key-only) khi đã hết menu con
        if (Array.isArray(kids) && kids.length === 0 && it.key && !it.path) {
          return false;
        }
        return true;
      });
  return loc(menuData);
}

// Custom Vietnamese locale với pagination text tùy chỉnh
const customViVN = {
  ...viVN,
  Table: {
    ...viVN.Table,
    filterTitle: 'Bộ lọc',
    filterConfirm: 'Đồng ý',
    filterReset: 'Làm mới',
    filterEmptyText: 'Không có bộ lọc',
    selectAll: 'Chọn tất cả trang hiện tại',
    selectInvert: 'Đảo ngược trang hiện tại',
    selectionAll: 'Chọn tất cả dữ liệu',
    sortTitle: 'Sắp xếp',
    expand: 'Mở rộng dòng',
    collapse: 'Thu gọn dòng',
    triggerDesc: 'Nhấn để sắp xếp giảm dần',
    triggerAsc: 'Nhấn để sắp xếp tăng dần',
    cancelSort: 'Nhấn để hủy sắp xếp',
  },
  Pagination: {
    ...viVN.Pagination,
    items_per_page: '/ trang',
    jump_to: 'Đi tới',
    jump_to_confirm: 'xác nhận',
    page: 'Trang',
    prev_page: 'Trang trước',
    next_page: 'Trang sau',
    prev_5: '5 trang trước',
    next_5: '5 trang sau',
    prev_3: '3 trang trước',
    next_3: '3 trang sau',
    page_size: 'Số mục mỗi trang',
  },
};

/**
 * Locale ProComponents (EditableProTable…).
 * Bản vi_VN gốc thiếu onlyAddOneLine → fallback nhãn Trung «只能新增一行».
 * Đồng thời sửa «Cứu» → «Lưu».
 */
const viVNProIntl = createIntl('vi_VN', {
  ...viVNPro,
  editableTable: {
    ...(viVNPro as any).editableTable,
    onlyAddOneLine: 'Chỉ có thể thêm một dòng',
    onlyOneLineEditor: 'Chỉ có thể sửa một dòng cùng lúc',
    action: {
      ...((viVNPro as any).editableTable?.action || {}),
      save: 'Lưu',
      cancel: 'Hủy',
      delete: 'Xóa',
      add: 'Thêm một dòng',
    },
  },
});

// Việt hóa toàn bộ message validate mặc định của Form (tránh lọt tiếng Trung khi rule không set message riêng)
const VALIDATE_MESSAGES_VI = {
  default: 'Giá trị của trường ${label} không hợp lệ',
  required: 'Vui lòng nhập ${label}',
  enum: '${label} phải là một trong [${enum}]',
  whitespace: '${label} không được để trống',
  date: {
    format: '${label} sai định dạng ngày',
    parse: '${label} không chuyển được sang ngày',
    invalid: '${label} là ngày không hợp lệ',
  },
  types: {
    string: '${label} không phải chuỗi hợp lệ',
    method: '${label} không phải hàm hợp lệ',
    array: '${label} không phải mảng hợp lệ',
    object: '${label} không phải đối tượng hợp lệ',
    number: '${label} không phải số hợp lệ',
    date: '${label} không phải ngày hợp lệ',
    boolean: '${label} không phải boolean hợp lệ',
    integer: '${label} không phải số nguyên hợp lệ',
    float: '${label} không phải số thực hợp lệ',
    regexp: '${label} không phải biểu thức chính quy hợp lệ',
    email: '${label} không phải email hợp lệ',
    url: '${label} không phải URL hợp lệ',
  },
  string: {
    len: '${label} phải đủ ${len} ký tự',
    min: '${label} tối thiểu ${min} ký tự',
    max: '${label} tối đa ${max} ký tự',
    range: '${label} phải từ ${min} đến ${max} ký tự',
  },
  number: {
    len: '${label} phải bằng ${len}',
    min: '${label} tối thiểu là ${min}',
    max: '${label} tối đa là ${max}',
    range: '${label} phải từ ${min} đến ${max}',
  },
  array: {
    len: 'Phải có ${len} phần tử ${label}',
    min: 'Tối thiểu ${min} phần tử ${label}',
    max: 'Tối đa ${max} phần tử ${label}',
    range: 'Số phần tử ${label} phải từ ${min} đến ${max}',
  },
  pattern: {
    mismatch: '${label} không khớp mẫu ${pattern}',
  },
};

/**
 * rootContainer - Wrap app với ConfigProvider
 */
export function rootContainer(container: React.ReactNode) {
  return (
    <ConfigProvider
      locale={customViVN}
      form={{ validateMessages: VALIDATE_MESSAGES_VI }}
      theme={{
        token: {
          colorPrimary: '#1890ff',
        },
      }}
    >
      <ProConfigProvider intl={viVNProIntl}>{container}</ProConfigProvider>
    </ConfigProvider>
  );
}

// Interface cho CurrentUser
export interface CurrentUser {
  id?: number;
  name: string;
  email?: string;
  role?: UserRole;
  roleLabel?: string;
  avatar?: string;
  permissions?: string[];
  roles?: Array<{ id: number; code: string; name: string }>;
}

// Interface cho InitialState
export interface InitialState {
  currentUser?: CurrentUser;
  permissions?: string[];
  /** Nhóm gốc danh mục loại KQNC — dùng sinh menu con */
  researchOutputMenuRoots?: ResearchOutputMenuRoot[];
  fetchUserInfo?: () => Promise<CurrentUser | undefined>;
  loading?: boolean;
}

// Key lưu trong localStorage (để lưu cache user info)
const USER_STORAGE_KEY = 'khcn-current-user';

// Hàm logout
const handleLogout = async () => {
  try {
    await apiLogout();
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    removeToken();
    localStorage.removeItem(USER_STORAGE_KEY);
    history.push('/login');
  }
};

/** Các đường dẫn công khai không yêu cầu JWT */
const PUBLIC_PATHS = new Set(['/login', '/register', '/projects', '/portal']);

function laDuongDanCongKhai(pathname: string): boolean {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return PUBLIC_PATHS.has(normalized);
}

/**
 * getInitialState - Load user info khi app khởi động
 * Kiểm tra token và fetch user từ API
 */
export async function getInitialState(): Promise<InitialState> {
  const { pathname } = history.location;
  const token = getToken();

  // Nếu không có token và không phải trang công khai -> redirect sang /login
  if (!token) {
    if (!laDuongDanCongKhai(pathname)) {
      history.push('/login');
    }
    return { currentUser: undefined };
  }

  const fetchUserInfo = async (): Promise<CurrentUser | undefined> => {
    try {
      const response = await getCurrentUser();
      if (response?.data) {
        const userData = response.data as any;
        const perms = normalizePermissions(userData);
        const hienThi = layVaiTroHienThi(userData.roles, userData.role);
        // role chính: ưu tiên vai trò không phải BASIC (phục vụ logic cũ)
        const role =
          hienThi.codes[0] ||
          (userData.role && !laVaiTroAnTrenUi(userData.role)
            ? userData.role
            : undefined) ||
          userData.roles?.find((r: any) => !laVaiTroAnTrenUi(r?.code))?.code;
        const currentUser: CurrentUser = {
          id: userData.id,
          name: userData.fullName ?? userData.full_name ?? userData.email ?? '',
          email: userData.email,
          role: role,
          roleLabel: hienThi.label,
          avatar: userData.avatar,
          permissions: perms,
          roles: userData.roles,
        };
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
        return currentUser;
      }
    } catch (e) {
      console.error('fetchUserInfo error:', e);
    }
    return undefined;
  };

  try {
    const currentUser = await fetchUserInfo();
    if (currentUser) {
      const researchOutputMenuRoots = coTheXemMenuKqnc(currentUser)
        ? await taiNhomGocMenuKqnc()
        : [];
      return {
        currentUser,
        permissions: currentUser.permissions ?? [],
        researchOutputMenuRoots,
        fetchUserInfo,
      };
    }
  } catch (error) {
    console.error('Error fetching current user:', error);
    removeToken();
    localStorage.removeItem(USER_STORAGE_KEY);
  }

  const cached = localStorage.getItem(USER_STORAGE_KEY);
  if (cached) {
    try {
      const user = JSON.parse(cached) as CurrentUser;
      const researchOutputMenuRoots = coTheXemMenuKqnc(user)
        ? await taiNhomGocMenuKqnc()
        : [];
      return {
        currentUser: user,
        permissions: user.permissions ?? [],
        researchOutputMenuRoots,
        fetchUserInfo,
      };
    } catch (e) {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }

  if (!laDuongDanCongKhai(pathname)) {
    history.push('/login');
  }
  return { currentUser: undefined };
}

// Helper để lấy label cho role (map legacy code → tên hiển thị)
function getRoleLabel(role: UserRole | string | undefined): string {
  const roleLabels: Record<string, string> = {
    NCV: 'Nghiên cứu viên',
    CNDT: 'Chủ nhiệm đề tài',
    TRUONG_DON_VI: 'Trưởng đơn vị',
    PHONG_KH: 'Phòng KH',
    QUANLY_KH_CNTT_HTQT: 'Phòng KH CNTT & HTQT',
    HOI_DONG: 'Thành viên hội đồng',
    LANH_DAO: 'Lãnh đạo',
    ADMIN: 'Quản trị viên',
    SUPER_ADMIN: 'Super Admin',
    BASIC: 'Cơ bản',
  };
  return roleLabels[role || ''] || (role as string) || '';
}

/** BASIC là vai trò nền — không hiển thị trên header user */
const laVaiTroAnTrenUi = (code?: string | null) =>
  String(code || '')
    .trim()
    .toUpperCase() === 'BASIC';

/**
 * Danh sách vai trò hiển thị: ưu tiên name từ API, bỏ BASIC.
 * Nếu chỉ còn BASIC → không hiện gì (hoặc để trống).
 */
function layVaiTroHienThi(
  roles?: Array<{ id?: number; code?: string; name?: string }> | null,
  fallbackRole?: string,
): { codes: string[]; labels: string[]; label: string } {
  const list = Array.isArray(roles) ? roles : [];
  const visible = list.filter((r) => !laVaiTroAnTrenUi(r?.code));
  if (visible.length > 0) {
    const labels = visible
      .map((r) => (r.name || '').trim() || getRoleLabel(r.code) || String(r.code || ''))
      .filter(Boolean);
    return {
      codes: visible.map((r) => String(r.code || '')).filter(Boolean),
      labels,
      label: labels.join(', '),
    };
  }
  // Không có roles từ API — fallback role đơn (vẫn ẩn BASIC)
  if (fallbackRole && !laVaiTroAnTrenUi(fallbackRole)) {
    const ten = getRoleLabel(fallbackRole);
    return { codes: [fallbackRole], labels: ten ? [ten] : [], label: ten };
  }
  return { codes: [], labels: [], label: '' };
}

/** Mỗi vai trò một dòng. Ưu tiên danh sách IAM, không thì tách chuỗi đã lưu. */
function dsVaiTroTheoDong(user?: CurrentUser): string[] {
  if (!user) return [];
  const tuApi = layVaiTroHienThi(user.roles, user.role).labels;
  if (tuApi.length) return tuApi;
  return (user.roleLabel || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Số đơn đăng ký đang chờ người có quyền xác nhận, cùng đơn vị. */
function MucDonChoXacNhan() {
  const [so, setSo] = useState(0);
  useEffect(() => {
    demDonDangKyChoXacNhan()
      .then((res) => setSo(Number(res.data?.count || 0)))
      .catch(() => setSo(0));
  }, []);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      Đơn đăng ký chờ xác nhận
      {so > 0 ? <Badge count={so} size="small" /> : null}
    </span>
  );
}

/**
 * Layout config - theo specs/layout-branding.md
 */
export const layout: RunTimeLayoutConfig = ({ initialState }) => {
  const currentUser = initialState?.currentUser;
  const canUsePersonalWorkspace = !!currentUser && !isAdminKeKhaiUser(currentUser);
  const dsVaiTro = dsVaiTroTheoDong(currentUser);
  // Header chỉ cao đủ 2 dòng vai trò. Từ vai trò thứ 3 thì gộp vào dấu ...
  const vaiTroTrenHeader = dsVaiTro.slice(0, 2);
  const conVaiTroAn = dsVaiTro.length > 2;
  const coQuyenXacNhanDangKy = hasAnyPermission(currentUser?.permissions ?? [], [
    PERM.project.unit_review,
  ]);

  // Helper function để lấy icon component từ tên
  const getIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = (allIcons as any)[iconName];
    if (IconComponent) {
      return <IconComponent style={{ marginRight: 8 }} />;
    }
    return null;
  };

  return {
    // ========== TOP MENU LAYOUT ==========
    layout: 'top',
    logo: '/logo-khcn.png',
    title: 'KH&CN',
    navTheme: 'light',
    contentWidth: 'Fluid',
    fixedHeader: true,
    splitMenus: false,
    // Việt hóa trang 403 / 404 mặc định của Umi Layout (thay thế tiếng Trung)
    unAccessible: (
      <Result
        status="403"
        title="403"
        subTitle="Xin lỗi, bạn không có quyền truy cập trang này."
        extra={
          <Button type="primary" onClick={() => history.push('/home')}>
            Về trang chủ
          </Button>
        }
      />
    ),
    noFound: (
      <Result
        status="404"
        title="404"
        subTitle="Xin lỗi, trang bạn truy cập không tồn tại."
        extra={
          <Button type="primary" onClick={() => history.push('/home')}>
            Về trang chủ
          </Button>
        }
      />
    ),
    menu: {
      locale: false,
      defaultOpenAll: false,
      autoClose: false,
      /** Tải lại nhóm gốc khi render menu — đảm bảo admin vẫn có menu con */
      request: async (
        _params: Record<string, unknown>,
        defaultMenuData: any[],
      ) => {
        // Chỉ user có quyền xem KQNC mới gọi API admin (tránh 403 với NCV thường).
        const coQuyen = coTheXemMenuKqnc(currentUser);
        let roots = initialState?.researchOutputMenuRoots ?? [];
        if (!roots.length && coQuyen) {
          roots = await taiNhomGocMenuKqnc();
        }
        const soLuong =
          roots.length > 0 && coQuyen
            ? await taiSoLuongKqncTheoNhom(roots)
            : undefined;
        // Lọc quyền trước khi gắn menu con KQNC — tránh TC-HC thấy «TM nhiệm vụ chờ phê duyệt»
        const menuDaLoc = locMenuTheoQuyen(
          defaultMenuData,
          currentUser?.permissions,
        );
        return ganMenuConKetQuaNckh(menuDaLoc, roots, soLuong);
      },
    },
    onPageChange: () => {
      const { pathname } = history.location;
      if (
        currentUser &&
        isAdminKeKhaiUser(currentUser) &&
        isPersonalWorkspacePath(pathname)
      ) {
        message.warning(
          'Tài khoản quản trị không dùng chức năng cá nhân. Vui lòng dùng tài khoản NCV hoặc trang quản lý hệ thống.',
        );
        history.replace('/home');
      }
    },
    token: {
      header: {
        colorBgHeader: 'transparent',
        colorHeaderTitle: '#ffffff',
        colorTextMenu: '#ffffff',
        colorTextMenuSecondary: '#ffffff',
        colorTextMenuSelected: '#ffffff',
        colorBgMenuItemSelected: 'rgba(255,255,255,0.25)',
        colorTextMenuActive: '#ffffff',
        colorBgMenuItemHover: 'rgba(255,255,255,0.15)',
        colorTextRightActionsItem: '#ffffff',
        heightLayoutHeader: 60,
      },
      sider: {
        colorMenuBackground: 'transparent',
        colorTextMenu: '#ffffff',
        colorTextMenuSelected: '#ffffff',
        colorBgMenuItemSelected: 'rgba(255,255,255,0.25)',
      },
      pageContainer: {
        paddingBlockPageContainerContent: 24,
        paddingInlinePageContainerContent: 32,
      },
    },
    // Custom logo + title trên header - 2 dòng
    headerTitleRender: (logo) => {
      return (
        <Link to="/home" className="khcn-top-header-logo">
          <div className="khcn-logo-wrapper">{logo}</div>
          <div className="khcn-title-wrapper">
            <span className="khcn-title-line1">KHCN</span>
            <span className="khcn-title-line2">ĐMST</span>
          </div>
        </Link>
      );
    },
    // Menu item render — menu cha có con thì không bọc Link (để hiện dropdown)
    menuItemRender: (item: any, dom: React.ReactNode) => {
      const coMenuCon =
        (Array.isArray(item.children) && item.children.length > 0) ||
        (Array.isArray(item.routes) && item.routes.length > 0);
      if (item.isUrl || coMenuCon) {
        return dom;
      }
      return <Link to={item.path || '/'}>{dom}</Link>;
    },
    // Submenu item render — mục lá trong dropdown cần Link
    subMenuItemRender: (item: any, dom: React.ReactNode) => {
      if (!item.path || item.isUrl) return dom;
      return <Link to={item.path}>{dom}</Link>;
    },
    // Header bên phải: Chuông + bánh răng Hệ thống + Họ tên
    actionsRender: () => {
      if (!currentUser) return [];

      return [
        <NotificationBell key="notifications" userId={currentUser.role} />,
        <Dropdown
          key="user"
          menu={{
            items: [
              {
                key: 'userInfo',
                label: (
                  <div className="khcn-user-dropdown-info">
                    <div className="khcn-user-name">{currentUser.name}</div>
                    {dsVaiTro.map((ten, i) => (
                      <div className="khcn-user-role" key={`${ten}-${i}`}>
                        {ten}
                      </div>
                    ))}
                  </div>
                ),
                disabled: true,
              },
              { type: 'divider' },
              ...(canUsePersonalWorkspace
                ? [
                    {
                      key: 'personalProfile',
                      label: 'Hồ sơ cán bộ của tôi',
                      onClick: () => history.push('/my-personal-profile'),
                    },
                    {
                      key: 'scientificProfile',
                      label: 'Hồ sơ khoa học của tôi',
                      onClick: () => history.push('/profile/me'),
                    },
                    {
                      key: 'myIdeas',
                      label: 'Ý tưởng của tôi',
                      onClick: () => history.push('/ideas/my'),
                    },
                    {
                      key: 'myProposals',
                      label: 'Đề xuất đề tài của tôi',
                      onClick: () => history.push('/projects/register?mine=1'),
                    },
                    ...(coQuyenXacNhanDangKy
                      ? [
                          {
                            key: 'donDangKyChoXacNhan',
                            label: <MucDonChoXacNhan />,
                            onClick: () => history.push('/projects/dang-ky-cho-xac-nhan'),
                          },
                        ]
                      : []),
                    {
                      key: 'myProjects',
                      label: 'Nhiệm vụ của tôi',
                      onClick: () => history.push('/projects/my'),
                    },
                    { type: 'divider' as const },
                  ]
                : []),
              {
                key: 'logout',
                icon: <LogoutOutlined />,
                label: 'Đăng xuất',
                onClick: handleLogout,
                danger: true,
              },
            ],
          }}
          placement="bottomRight"
        >
          <Space className="khcn-user-trigger-top">
            <Avatar
              size="small"
              icon={<UserOutlined />}
              src={currentUser.avatar}
              style={{ backgroundColor: '#1890ff' }}
            />
            <span className="khcn-user-text-top" title={dsVaiTro.join('\n')}>
              <span className="khcn-user-name-top">{currentUser.name}</span>
              {vaiTroTrenHeader.map((ten, i) => {
                const laDongCuoiBiCat = conVaiTroAn && i === vaiTroTrenHeader.length - 1;
                return (
                  <span className="khcn-user-role-top" key={`${ten}-${i}`}>
                    {laDongCuoiBiCat ? `${ten}...` : ten}
                  </span>
                );
              })}
            </span>
          </Space>
        </Dropdown>,
        // Sát góc trên bên phải
        <AdminSettingsGear key="admin-settings" />,
      ];
    },
    // Logout handler
    logout: handleLogout,
  };
};
