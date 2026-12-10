/**
 * API công khai tra cứu đề tài KH&CN (không yêu cầu JWT, đã ẩn SĐT/Email/CCCD ở BE)
 */

export interface PublicProjectItem {
  id: number;
  code: string;
  title: string;
  field: string | null;
  level: string | null;
  year: number | null;
  startDate: string | null;
  endDate: string | null;
  ownerName: string;
  hostUnit: string | null;
  status: string;
  executionStatus: string | null;
  summary: string | null;
}

export interface PublicProjectDetail extends PublicProjectItem {
  durationMonths: number | null;
  urgency: string | null;
  detailedObjectives: string | null;
  researchContent: string | null;
  expectedProducts: Array<{
    name: string;
    quantity: string | null;
    quality: string | null;
  }>;
  members: Array<{
    fullName: string;
    role: string;
  }>;
}

export interface PublicProjectListParams {
  q?: string;
  level?: string;
  year?: number;
  executionStatus?: string;
  page?: number;
  perPage?: number;
}

export interface PublicProjectListResponse {
  success: boolean;
  data: PublicProjectItem[];
  meta: {
    total: number;
    perPage: number;
    currentPage: number;
    lastPage: number;
  };
}

export async function layDanhSachDeTaiCongKhai(
  params: PublicProjectListParams = {},
): Promise<PublicProjectListResponse> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.level) qs.set('level', params.level);
  if (params.year) qs.set('year', String(params.year));
  if (params.executionStatus) qs.set('executionStatus', params.executionStatus);
  if (params.page) qs.set('page', String(params.page));
  if (params.perPage) qs.set('perPage', String(params.perPage));

  const url = `/api/public/projects${qs.toString() ? `?${qs.toString()}` : ''}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error('Không thể tải danh sách đề tài công khai.');
  }
  return res.json();
}

export async function layChiTietDeTaiCongKhai(
  id: number,
): Promise<{ success: boolean; data: PublicProjectDetail }> {
  const res = await fetch(`/api/public/projects/${id}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Không thể tải chi tiết đề tài.');
  }
  return res.json();
}
