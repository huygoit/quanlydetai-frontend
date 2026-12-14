import { defineConfig } from '@umijs/max';

export default defineConfig({
  // Hash tên file JS/CSS — tránh production dính chunk cũ sau deploy (lỗi call of undefined)
  hash: true,
  antd: {
    configProvider: {},
  },
  locale: {
    default: 'vi-VN',
    antd: true,
    baseNavigator: false,
  },

  // Proxy /api sang backend (dev). Đổi target nếu chạy API cổng khác.
  proxy: {
    '/api': {
      target: 'http://localhost:3333',
      changeOrigin: true,
      // Sao lưu / báo cáo có thể lâu — tránh 504 mặc định của proxy
      timeout: 600000,
      proxyTimeout: 600000,
    },
    /**
     * Proxy file tĩnh upload (chứng chỉ/đính kèm) sang backend.
     * Backend phục vụ theo route: GET /storage/profile-attachments/:filename
     */
    '/storage': {
      target: 'http://localhost:3333',
      changeOrigin: true,
      timeout: 120000,
      proxyTimeout: 120000,
    },
    /** Biên bản xét chọn (HTML) trong public/uploads */
    '/uploads': {
      target: 'http://localhost:3333',
      changeOrigin: true,
      timeout: 120000,
      proxyTimeout: 120000,
    },
  },
  access: {},
  model: {},
  initialState: {},
  request: {},
  layout: {
    title: 'KHCN & ĐMST',
    locale: false,
  },
  routes: [
    // Trang đăng nhập - không hiển thị layout
    {
      path: '/login',
      component: '@/pages/login',
      layout: false,
    },
    // Trang đăng ký - không hiển thị layout
    {
      path: '/register',
      component: '@/pages/user/Register',
      layout: false,
    },
    // Cổng tra cứu đề tài công khai - không yêu cầu đăng nhập
    {
      path: '/projects',
      component: '@/pages/public/projects',
      layout: false,
    },
    {
      path: '/portal',
      redirect: '/projects',
    },
    {
      path: '/projects/call-for-proposals/:id/xem',
      component: '@/pages/projects/call-for-proposals/xem',
      layout: false,
      access: 'canViewCfp',
    },

    {
      path: '/home',
      name: 'Dashboard',
      icon: 'AreaChartOutlined',
      component: '@/pages/Home',
      access: 'canViewHome',
    },

    // Hồ sơ - cha chung: user thấy 2 mục cá nhân, admin thấy 2 mục quản lý (tự lọc theo quyền)
    {
      key: 'menu-ho-so',
      name: 'Hồ sơ',
      icon: 'IdcardOutlined',
      access: 'canViewProfileMenu',
      routes: [
        {
          path: '/profile/me',
          name: 'Hồ sơ khoa học của tôi',
          icon: 'SolutionOutlined',
          component: '@/pages/profile/me',
          access: 'canViewProfileSelf',
        },
        {
          path: '/my-personal-profile',
          name: 'Hồ sơ cán bộ của tôi',
          icon: 'UserOutlined',
          component: '@/pages/my-personal-profile',
          access: 'canUsePersonalWorkspace',
        },
        {
          path: '/profile/list',
          name: 'Danh sách Hồ sơ khoa học',
          icon: 'TeamOutlined',
          component: '@/pages/profile/list',
          access: 'canViewProfileAll',
        },
        {
          // Master nhân sự = staffs (personal_profiles chỉ còn lớp legacy/form)
          path: '/admin/staffs',
          name: 'Danh sách hồ sơ nhân sự',
          icon: 'IdcardOutlined',
          component: '@/pages/admin/staffs',
          access: 'canViewStaffDirectory',
        },
        {
          path: '/admin/students',
          name: 'Hồ sơ sinh viên',
          icon: 'TeamOutlined',
          component: '@/pages/admin/students',
          access: 'canViewStaffDirectory',
        },
      ],
    },
    // Lý lịch khoa học - trang in/PDF standalone (không layout Pro để in sạch)
    {
      path: '/profile/cv',
      name: 'Lý lịch khoa học',
      component: '@/pages/profile/cv',
      access: 'canViewProfileSelf',
      layout: false,
      hideInMenu: true,
    },
    // Chi tiết hồ sơ (hidden route)
    {
      path: '/profile/:id',
      name: 'Chi tiết hồ sơ',
      component: '@/pages/profile/detail',
      access: 'canViewProfileAll',
      hideInMenu: true,
    },

    // Ngân hàng ý tưởng
    {
      path: '/ideas',
      name: 'Ý tưởng',
      icon: 'BulbOutlined',
      access: 'canViewIdeaBank',
      routes: [
        {
          path: '/ideas/new',
          name: 'Tạo ý tưởng mới',
          component: '@/pages/ideas/new',
          access: 'canViewMyIdeas',
          hideInMenu: true,
        },
        {
          path: '/ideas/list',
          name: 'Danh sách ý tưởng',
          icon: 'UnorderedListOutlined',
          component: '@/pages/ideas/list',
          access: 'canViewIdeaBank',
        },
        {
          path: '/ideas/my',
          name: 'Ý tưởng của tôi',
          icon: 'UserOutlined',
          component: '@/pages/ideas/my',
          access: 'canViewMyIdeas',
        },
        {
          path: '/ideas/review',
          name: 'Sơ loại & đặt hàng',
          icon: 'AuditOutlined',
          component: '@/pages/ideas/review',
          access: 'canManageIdeaBank',
        },
        {
          path: '/ideas/council',
          name: 'Hội đồng chấm điểm',
          icon: 'TrophyOutlined',
          component: '@/pages/ideas/council',
          access: 'canAccessCouncil',
        },
      ],
    },

    // Đề tài nghiên cứu (quy trình) — dùng key riêng (không đặt path để tránh xung đột React Router v6 và không đè /projects công khai)
    {
      key: 'menu-de-tai',
      name: 'Đề tài',
      icon: 'ProjectOutlined',
      access: 'canViewProjectsSection',
      routes: [
        {
          path: '/projects/register',
          name: 'Danh mục nhiệm vụ đề xuất',
          icon: 'FormOutlined',
          component: '@/pages/projects/register',
          access: 'canViewProjectRegister',
        },
        {
          path: '/projects/call-for-proposals',
          name: 'Thông báo tuyển chọn',
          icon: 'NotificationOutlined',
          component: '@/pages/projects/call-for-proposals',
          access: 'canViewCfp',
        },
        {
          path: '/projects/call-for-proposals/form',
          name: 'Tạo thông báo tuyển chọn',
          component: '@/pages/projects/call-for-proposals/form',
          access: 'canCreateCfp',
          hideInMenu: true,
        },
        {
          path: '/projects/call-for-proposals/form/:id',
          name: 'Sửa thông báo tuyển chọn',
          component: '@/pages/projects/call-for-proposals/form',
          access: 'canUpdateCfp',
          hideInMenu: true,
        },
        {
          path: '/projects/call-for-proposals/news',
          name: 'Tin tức tuyển chọn nhiệm vụ',
          icon: 'ReadOutlined',
          component: '@/pages/projects/call-for-proposals/news',
          access: 'canViewCfp',
        },
        {
          path: '/projects/call-for-proposals/news/:id',
          name: 'Chi tiết tin tuyển chọn',
          component: '@/pages/projects/call-for-proposals/news/detail',
          access: 'canViewCfp',
          hideInMenu: true,
        },
        {
          path: '/projects/call-for-proposals/:id',
          name: 'Chi tiết thông báo tuyển chọn',
          component: '@/pages/projects/call-for-proposals/detail',
          access: 'canViewCfp',
          hideInMenu: true,
        },
        {
          path: '/projects/xet-duyet-dang-ky',
          name: 'Xét duyệt đăng ký',
          icon: 'AuditOutlined',
          component: '@/pages/projects/xet-duyet-dang-ky',
          access: 'canReviewRegistration',
        },
        {
          path: '/projects/xet-duyet-dang-ky/:id',
          name: 'So sánh đơn đăng ký',
          component: '@/pages/projects/xet-duyet-dang-ky/detail',
          access: 'canReviewRegistration',
          hideInMenu: true,
        },
        {
          path: '/projects/defenses',
          name: 'Tổ chức thẩm định',
          icon: 'TeamOutlined',
          component: '@/pages/projects/defenses',
          access: 'canManageOutlineDefense',
        },
        {
          path: '/projects/defenses/my-tasks',
          name: 'Phiếu đánh giá TM của tôi',
          icon: 'FormOutlined',
          component: '@/pages/projects/defenses/my-tasks',
        },
        {
          path: '/projects/final-eval/my',
          name: 'Hội đồng đánh giá của tôi',
          icon: 'TeamOutlined',
          component: '@/pages/projects/final-eval/my',
        },
        {
          path: '/projects/final-eval/my/:outlineId/minutes',
          name: 'Biên bản đánh giá KQCK',
          component: '@/pages/projects/final-eval/my/minutes',
          hideInMenu: true,
        },
        {
          path: '/projects/final-eval/my/:outlineId',
          name: 'Chi tiết hội đồng đánh giá',
          component: '@/pages/projects/final-eval/my/detail',
          hideInMenu: true,
        },
        {
          path: '/projects/final-eval/tracking',
          name: 'Phiếu đánh giá cuối kỳ',
          icon: 'FundOutlined',
          component: '@/pages/projects/final-eval/tracking',
        },
        {
          path: '/projects/final-eval/tracking/:outlineId',
          name: 'Chi tiết phiếu ĐGCK',
          component: '@/pages/projects/final-eval/tracking/detail',
          hideInMenu: true,
        },
        {
          path: '/projects/final-eval/:outlineId',
          name: 'Nhập phiếu đánh giá KQCK',
          component: '@/pages/projects/final-eval/form',
          hideInMenu: true,
        },
        {
          path: '/projects/defenses/bm05a/:sheetId',
          name: 'Nhập BM.05a',
          component: '@/pages/projects/defenses/bm05a',
          hideInMenu: true,
        },
        {
          path: '/projects/defenses/:id',
          name: 'Chi tiết phiên thẩm định',
          component: '@/pages/projects/defenses/detail',
          hideInMenu: true,
        },
        {
          path: '/projects/outline-approvals',
          name: 'TM nhiệm vụ chờ phê duyệt',
          icon: 'AuditOutlined',
          component: '@/pages/projects/outline-approvals',
          access: 'canViewOutlineApprovals',
        },
        {
          path: '/projects/outline-approvals/:id',
          name: 'Chi tiết phê duyệt TM',
          component: '@/pages/projects/outline-approvals/detail',
          access: 'canViewOutlineApprovals',
          hideInMenu: true,
        },
        {
          path: '/projects/contracts',
          name: 'Hợp đồng nhiệm vụ',
          icon: 'FileProtectOutlined',
          component: '@/pages/projects/contracts',
          access: 'canViewProjectContracts',
        },
        {
          path: '/projects/contracts/:id',
          name: 'Chi tiết hợp đồng',
          component: '@/pages/projects/contracts/detail',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          path: '/projects/nghiem-thu-thanh-ly',
          name: 'Nghiệm thu, thanh lý nhiệm vụ',
          icon: 'CheckSquareOutlined',
          component: '@/pages/projects/nghiem-thu-thanh-ly',
          access: 'canViewProjectContracts',
        },
        {
          path: '/projects/nghiem-thu-thanh-ly/:id',
          name: 'Chi tiết nghiệm thu / thanh lý',
          component: '@/pages/projects/nghiem-thu-thanh-ly/detail',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          // PKH duyệt tạm ứng (YCKT_PKH) — KH-TC xem ở menu Tài chính
          path: '/projects/payments',
          name: 'Danh sách yêu cầu tạm ứng',
          icon: 'WalletOutlined',
          component: '@/pages/projects/payments',
          access: 'canViewPaymentInboxPkh',
        },
        {
          path: '/projects/payments/:id',
          name: 'Duyệt hồ sơ tạm ứng',
          component: '@/pages/projects/payments/detail',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          path: '/projects/adjustments/:id',
          name: 'Phiếu điều chỉnh',
          component: '@/pages/projects/adjustments/redirect',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          path: '/projects/execution/:outlineId',
          name: 'Triển khai nhiệm vụ',
          component: '@/pages/projects/execution',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          path: '/projects/procurements',
          name: 'Danh sách yêu cầu mua sắm',
          icon: 'ShoppingCartOutlined',
          component: '@/pages/projects/procurements',
          access: 'canViewProcurementInbox',
        },
        {
          path: '/projects/procurements/:id',
          name: 'Chi tiết yêu cầu mua sắm',
          component: '@/pages/projects/procurements/redirect',
          access: 'canViewProcurementInbox',
          hideInMenu: true,
        },
        {
          // Deep-link cũ / alias tab tiến độ trong màn triển khai (không hiện menu)
          path: '/projects/progress/:outlineId',
          name: 'Chi tiết báo cáo tiến độ',
          component: '@/pages/projects/execution',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          path: '/projects/final/:outlineId',
          name: 'Đánh giá cuối kỳ',
          component: '@/pages/projects/execution',
          access: 'canOpenModule56',
          hideInMenu: true,
        },
        {
          path: '/projects/dang-ky-cho-xac-nhan',
          name: 'Đơn đăng ký chờ xác nhận',
          component: '@/pages/projects/dang-ky-cho-xac-nhan',
          access: 'canOpenRegistrationQueue',
          hideInMenu: true,
        },
        {
          path: '/projects/dang-ky',
          name: 'Đăng ký thực hiện',
          component: '@/pages/projects/dang-ky',
          access: 'canViewCfp',
          hideInMenu: true,
        },
        {
          path: '/projects/register/form',
          name: 'Nộp hồ sơ đề xuất',
          component: '@/pages/projects/register/form',
          access: 'canCreateProjectProposal',
          hideInMenu: true,
        },
        {
          path: '/projects/register/form/:id',
          name: 'Sửa hồ sơ đề xuất',
          component: '@/pages/projects/register/form',
          access: 'canCreateProjectProposal',
          hideInMenu: true,
        },
        {
          path: '/projects/my',
          name: 'Nhiệm vụ của tôi',
          icon: 'FolderOpenOutlined',
          component: '@/pages/projects/my',
          access: 'canViewMyOutlines',
        },
        {
          path: '/projects/outlines/form/:id',
          name: 'Soạn thuyết minh',
          component: '@/pages/projects/outlines/form',
          access: 'canOpenOutlineForm',
          hideInMenu: true,
        },
      ],
    },

    // Tài chính: CNNV lập BM.07 + KH-TC inbox tạm ứng / quyết toán
    {
      path: '/finance',
      name: 'Tài chính',
      icon: 'DollarCircleOutlined',
      access: 'canViewFinanceSection',
      routes: [
        {
          path: '/finance/requests',
          name: 'Tạm ứng & thanh toán',
          icon: 'FormOutlined',
          component: '@/pages/finance/requests',
          access: 'canViewTaskFinance',
        },
        {
          // KH-TC xử lý tạm ứng (YCKT_TC) — PKH xem ở menu Đề tài
          path: '/finance/payments',
          name: 'Danh sách yêu cầu tạm ứng',
          icon: 'WalletOutlined',
          component: '@/pages/projects/payments',
          access: 'canViewPaymentInboxTc',
        },
        {
          path: '/finance/settlements',
          name: 'Nhiệm vụ chờ quyết toán',
          icon: 'AuditOutlined',
          component: '@/pages/finance/settlements',
          access: 'canViewSettlementInbox',
        },
        {
          path: '/finance/overview',
          name: 'Tổng quan kinh phí',
          icon: 'FundOutlined',
          component: '@/pages/finance/overview',
          access: 'canViewFinance',
          hideInMenu: true,
        },
      ],
    },

    // Kết quả NCKH — menu con sinh động từ nhóm gốc danh mục loại KQNC
    {
      path: '/research-outputs',
      name: 'Kết quả NCKH',
      icon: 'ExperimentOutlined',
      access: 'canViewResearchOutputs',
      routes: [
        {
          path: '/research-outputs',
          redirect: '/research-outputs/all',
        },
        {
          path: '/research-outputs/new',
          name: 'Thêm kết quả NCKH',
          component: '@/pages/research-outputs/form',
          access: 'canCreateResearchOutput',
          hideInMenu: true,
        },
        {
          path: '/research-outputs/edit/:id',
          name: 'Sửa kết quả NCKH',
          component: '@/pages/research-outputs/form',
          access: 'canUpdateResearchOutput',
          hideInMenu: true,
        },
        {
          path: '/research-outputs/:rootTypeKey',
          component: '@/pages/research-outputs/list',
          access: 'canViewResearchOutputs',
          hideInMenu: true,
        },
      ],
    },

    // Báo cáo & thống kê
    {
      path: '/reports',
      name: 'Báo cáo',
      icon: 'BarChartOutlined',
      access: 'canViewReports',
      routes: [
        {
          path: '/reports/by-unit',
          name: 'Theo đơn vị',
          icon: 'ClusterOutlined',
          component: '@/pages/reports/by-unit',
          access: 'canViewReports',
          hideInMenu: true,
        },
        {
          path: '/reports/by-level',
          name: 'Theo cấp đề tài',
          icon: 'SlidersOutlined',
          component: '@/pages/reports/by-level',
          access: 'canViewReports',
          hideInMenu: true,
        },
        {
          path: '/reports/nckh-hours',
          name: 'Thống kê giờ NCKH',
          icon: 'FieldTimeOutlined',
          component: '@/pages/reports/nckh-hours',
          access: 'canViewReports',
        },
        {
          path: '/reports/nckh-data',
          name: 'Thống kê kết quả NCKH',
          icon: 'TableOutlined',
          component: '@/pages/reports/nckh-data',
          access: 'canViewReports',
        },
      ],
    },
    {
      path: '/reports/dashboard',
      redirect: '/home',
      hideInMenu: true,
    },

    // Hệ thống — ẩn top menu, mở từ icon bánh răng góc phải (cạnh họ tên)
    {
      path: '/admin',
      name: 'Hệ thống',
      icon: 'SettingOutlined',
      access: 'canViewAdmin',
      hideInMenu: true,
      routes: [
        // --- Nhóm 1: Người dùng & phân quyền ---
        {
          path: '/admin/users',
          name: 'Quản lý người dùng',
          icon: 'UserOutlined',
          component: '@/pages/admin/users',
          access: 'canViewUsers',
        },
        {
          path: '/admin/iam/roles',
          name: 'Vai trò',
          icon: 'CrownOutlined',
          component: '@/pages/admin/iam/roles',
          access: 'canViewRoles',
        },
        {
          path: '/admin/iam/roles/:id/permissions',
          name: 'Phân quyền vai trò',
          component: '@/pages/admin/iam/roles/permissions',
          access: 'canViewRoles',
          hideInMenu: true,
        },
        {
          path: '/admin/iam/permissions',
          name: 'Quyền',
          icon: 'KeyOutlined',
          component: '@/pages/admin/iam/permissions',
          access: 'canViewPermissions',
        },
        {
          path: '/admin/iam/user-roles',
          name: 'Gán vai trò người dùng',
          icon: 'UserSwitchOutlined',
          component: '@/pages/admin/iam/user-roles',
          access: 'canViewUsers',
        },
        // --- Nhóm 2: Danh mục / Nhật ký / Cấu hình (cách nhóm trên bằng gạch phân cách qua CSS) ---
        {
          path: '/admin/catalog',
          name: 'Danh mục hệ thống',
          icon: 'AppstoreOutlined',
          component: '@/pages/admin/catalog',
          access: 'canViewCatalog',
        },
        {
          path: '/admin/audit-log',
          name: 'Nhật ký hệ thống',
          icon: 'FileSearchOutlined',
          component: '@/pages/admin/audit-log',
          access: 'canViewAdmin',
        },
        {
          path: '/admin/backup',
          name: 'Sao lưu dữ liệu',
          icon: 'DatabaseOutlined',
          component: '@/pages/admin/backup',
          access: 'isSuperAdmin',
        },
        {
          path: '/admin/school-profile',
          name: 'Profile trường',
          icon: 'BankOutlined',
          component: '@/pages/admin/school-profile',
          access: 'canViewSchoolProfile',
        },
        {
          path: '/admin/config',
          name: 'Mẫu biểu mẫu DOCX',
          icon: 'FileWordOutlined',
          component: '@/pages/admin/config',
          access: 'canViewContractTemplates',
        },
        // Route ẩn (truy cập qua nút bấm, không hiện trên menu)
        {
          path: '/admin/staffs/new',
          component: '@/pages/admin/staffs/edit',
          access: 'canCreatePersonalProfile',
          hideInMenu: true,
        },
        {
          path: '/admin/staffs/:id/edit',
          component: '@/pages/admin/staffs/edit',
          access: 'canEditPersonalProfile',
          hideInMenu: true,
        },
      ],
    },

    // Redirect mặc định
    {
      path: '/',
      redirect: '/home',
    },
  ],
  npmClient: 'npm',
});
