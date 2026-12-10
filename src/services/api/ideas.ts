/**
 * Ideas API Service (Ngân hàng ý tưởng)
 */
import { get, post, put, patch, del, getToken, API_BASE_URL, ApiResponse, PaginatedResponse } from '../request';

// Types
export type ProjectLevel =
  | 'TRUONG_THUONG_NIEN'
  | 'TRUONG_DAT_HANG'
  | 'DAI_HOC_DA_NANG'
  | 'BO_GDDT'
  | 'NHA_NUOC'
  | 'NAFOSTED'
  | 'TINH_THANH_PHO'
  | 'DOANH_NGHIEP';

export type IdeaStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REVIEWING'
  | 'APPROVED_INTERNAL'
  | 'PROPOSED_FOR_ORDER'
  | 'APPROVED_FOR_ORDER'
  | 'REJECTED';

export type IdeaPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type RejectStage =
  | 'PHONG_KH_SO_LOAI'
  | 'HOI_DONG_DE_XUAT'
  | 'LANH_DAO_PHE_DUYET';

export interface Idea {
  id: number;
  code: string;
  title: string;
  summary: string;
  field: string;
  suitableLevels: ProjectLevel[];
  ownerId: number;
  ownerName: string;
  ownerUnit: string;
  status: IdeaStatus;
  priority?: IdeaPriority;
  noteForReview?: string;
  rejectedStage?: RejectStage;
  rejectedReason?: string;
  rejectedByRole?: 'PHONG_KH' | 'HOI_DONG' | 'LANH_DAO';
  rejectedAt?: string;
  linkedProjectId?: string;
  /** ID đề xuất đề tài tạo từ ý tưởng (nếu có) */
  linkedProposalId?: number | null;
  councilSessionId?: number;
  councilAvgWeightedScore?: number;
  councilAvgNoveltyScore?: number;
  councilAvgFeasibilityScore?: number;
  councilAvgAlignmentScore?: number;
  councilAvgAuthorCapacityScore?: number;
  councilSubmittedCount?: number;
  councilMemberCount?: number;
  councilRecommendation?: 'PROPOSE_ORDER' | 'NOT_PROPOSE';
  councilScoredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IdeaQueryParams {
  keyword?: string;
  field?: string;
  unit?: string;
  status?: IdeaStatus;
  suitableLevels?: ProjectLevel[];
  priority?: IdeaPriority;
  ownerId?: number;
  page?: number;
  perPage?: number;
}

export interface IdeaCreateData {
  title: string;
  field: string;
  suitableLevels: ProjectLevel[];
  summary: string;
}

// API Functions

/**
 * Lấy danh sách ý tưởng (tất cả / filter - dùng cho Danh sách ý tưởng)
 */
export async function queryIdeas(params?: IdeaQueryParams): Promise<PaginatedResponse<Idea>> {
  return get<PaginatedResponse<Idea>>('/api/ideas', params);
}

/**
 * Lấy danh sách ý tưởng của tôi (chỉ của user đang đăng nhập)
 */
export async function queryMyIdeas(params?: Omit<IdeaQueryParams, 'ownerId'>): Promise<PaginatedResponse<Idea>> {
  return get<PaginatedResponse<Idea>>('/api/ideas/my', params);
}

/**
 * Lấy chi tiết ý tưởng
 */
export async function getIdea(id: number): Promise<ApiResponse<Idea>> {
  return get<ApiResponse<Idea>>(`/api/ideas/${id}`);
}

/**
 * Tạo ý tưởng mới
 */
export async function createIdea(data: IdeaCreateData): Promise<ApiResponse<Idea>> {
  return post<ApiResponse<Idea>>('/api/ideas', data);
}

/**
 * Cập nhật ý tưởng (chỉ DRAFT)
 */
export async function updateIdea(id: number, data: Partial<IdeaCreateData>): Promise<ApiResponse<Idea>> {
  return put<ApiResponse<Idea>>(`/api/ideas/${id}`, data);
}

/**
 * Xóa ý tưởng (chỉ DRAFT)
 */
export async function deleteIdea(id: number): Promise<ApiResponse<null>> {
  return del<ApiResponse<null>>(`/api/ideas/${id}`);
}

/**
 * Gửi ý tưởng (DRAFT → SUBMITTED)
 */
export async function submitIdea(id: number): Promise<ApiResponse<Idea>> {
  return post<ApiResponse<Idea>>(`/api/ideas/${id}/submit`);
}

/**
 * Phòng KH: Tiếp nhận (SUBMITTED → REVIEWING)
 */
export async function receiveIdea(id: number): Promise<ApiResponse<Idea>> {
  return post<ApiResponse<Idea>>(`/api/ideas/${id}/receive`);
}

/**
 * Phòng KH: Sơ loại xong (REVIEWING → APPROVED_INTERNAL)
 */
export async function approveInternalIdea(
  id: number,
  data: { priority?: IdeaPriority; noteForReview?: string }
): Promise<ApiResponse<Idea>> {
  return post<ApiResponse<Idea>>(`/api/ideas/${id}/approve-internal`, data);
}

/**
 * Hội đồng: Đề xuất đặt hàng (APPROVED_INTERNAL → PROPOSED_FOR_ORDER)
 */
export async function proposeOrderIdea(
  id: number,
  data: { priority?: IdeaPriority; noteForReview?: string }
): Promise<ApiResponse<Idea>> {
  return post<ApiResponse<Idea>>(`/api/ideas/${id}/propose-order`, data);
}

/**
 * Lãnh đạo: Phê duyệt đặt hàng (PROPOSED_FOR_ORDER → APPROVED_FOR_ORDER)
 * BE tự tạo đề xuất đề tài DRAFT từ ý tưởng.
 */
export async function approveOrderIdea(
  id: number,
  data: { noteForReview?: string }
): Promise<
  ApiResponse<Idea> & {
    proposal?: { id: number; code: string; created: boolean } | null;
  }
> {
  return post(`/api/ideas/${id}/approve-order`, data);
}

/**
 * Từ chối ý tưởng
 */
export async function rejectIdea(
  id: number,
  data: { rejectedReason: string; rejectedByRole?: 'PHONG_KH' | 'HOI_DONG' | 'LANH_DAO' }
): Promise<ApiResponse<Idea>> {
  return post<ApiResponse<Idea>>(`/api/ideas/${id}/reject`, data);
}

/**
 * Khởi tạo / lấy lại đề xuất đề tài từ ý tưởng đã phê duyệt đặt hàng (idempotent).
 */
export async function createProjectFromIdea(
  id: number
): Promise<
  ApiResponse<{
    ideaId: number;
    linkedProjectId: string;
    linkedProposalId: number;
    created: boolean;
  }>
> {
  return post(`/api/ideas/${id}/create-project`);
}

/** Mời thuyết minh thẳng Module 4 (Phương án A: tự tạo/duyệt Đề xuất + bản nháp Thuyết minh) */
export async function inviteIdeaToOutline(
  id: number
): Promise<
  ApiResponse<{
    ideaId: number;
    proposalId: number;
    proposalCode: string;
    outlineId: number;
    outlineCode: string;
    createdOutline: boolean;
  }>
> {
  return post(`/api/ideas/${id}/invite-outline`);
}

/** Chuyển trạng thái tự do trên Kanban (có lý do nếu sang REJECTED) */
export async function updateIdeaKanbanStatus(
  id: number,
  status: IdeaStatus,
  reason?: string
): Promise<ApiResponse<{ id: number; status: IdeaStatus; rejectedReason?: string | null }>> {
  return patch(`/api/ideas/${id}/kanban-status`, { status, reason });
}

/** Xuất file Excel danh mục đặt hàng */
export async function exportOrderIdeasExcel(params?: {
  status?: string;
  field?: string;
  keyword?: string;
  year?: number;
}): Promise<void> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.field) qs.set('field', params.field);
  if (params?.keyword) qs.set('keyword', params.keyword);
  if (params?.year) qs.set('year', String(params.year));
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const token = getToken();
  const res = await fetch(`${API_BASE_URL}/api/ideas/export-order-excel${query}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Không thể xuất file Excel danh mục đặt hàng');
  }
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `danh_muc_dat_hang_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export interface IdeaCommentItem {
  id: number;
  ideaId: number;
  userId: number;
  userName: string;
  userRole: string;
  parentId: number | null;
  content: string;
  createdAt: string;
}

export async function getIdeaComments(
  ideaId: number
): Promise<ApiResponse<IdeaCommentItem[]>> {
  return get(`/api/ideas/${ideaId}/comments`);
}

export async function createIdeaComment(
  ideaId: number,
  content: string,
  parentId?: number | null
): Promise<ApiResponse<IdeaCommentItem>> {
  return post(`/api/ideas/${ideaId}/comments`, {
    content,
    parentId: parentId ?? null,
  });
}

export async function deleteIdeaComment(
  ideaId: number,
  commentId: number
): Promise<ApiResponse<void>> {
  return del(`/api/ideas/${ideaId}/comments/${commentId}`);
}

/**
 * Map màu/nhãn cấp ý tưởng (fallback khi chưa tải catalogs).
 * Options thật lấy từ GET /api/catalogs/by-type/IDEA_LEVEL.
 */
export const PROJECT_LEVEL_MAP: Record<ProjectLevel, { text: string; color: string }> = {
  TRUONG_THUONG_NIEN: { text: 'Cấp trường thường niên', color: 'blue' },
  TRUONG_DAT_HANG: { text: 'Cấp trường đặt hàng', color: 'cyan' },
  DAI_HOC_DA_NANG: { text: 'Cấp Đại học Đà Nẵng', color: 'geekblue' },
  BO_GDDT: { text: 'Cấp Bộ GD&ĐT', color: 'purple' },
  NHA_NUOC: { text: 'Cấp Nhà nước', color: 'magenta' },
  NAFOSTED: { text: 'NAFOSTED', color: 'volcano' },
  TINH_THANH_PHO: { text: 'Cấp Tỉnh/Thành phố', color: 'orange' },
  DOANH_NGHIEP: { text: 'Doanh nghiệp', color: 'gold' },
};

export const IDEA_STATUS_MAP: Record<IdeaStatus, { text: string; color: string }> = {
  DRAFT: { text: 'Nháp', color: 'default' },
  SUBMITTED: { text: 'Đã gửi', color: 'processing' },
  REVIEWING: { text: 'Đang sơ loại', color: 'warning' },
  APPROVED_INTERNAL: { text: 'Đã sơ loại', color: 'cyan' },
  PROPOSED_FOR_ORDER: { text: 'Đã đề xuất đặt hàng', color: 'geekblue' },
  APPROVED_FOR_ORDER: { text: 'Đã phê duyệt đặt hàng', color: 'success' },
  REJECTED: { text: 'Từ chối', color: 'error' },
};

export const IDEA_PRIORITY_MAP: Record<IdeaPriority, { text: string; color: string }> = {
  LOW: { text: 'Thấp', color: 'default' },
  MEDIUM: { text: 'Trung bình', color: 'blue' },
  HIGH: { text: 'Cao', color: 'red' },
};
