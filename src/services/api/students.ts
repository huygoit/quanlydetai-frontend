import { get, post, put, del, ApiResponse, PaginatedResponse } from '../request';

export interface StudentItem {
  id: number;
  studentCode: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName: string;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  classCode?: string | null;
  className?: string | null;
  courseName?: string | null;
  status?: string | null;
  majorCodeRaw?: string | null;
  majorName?: string | null;
  departmentId?: number | null;
  departmentName?: string | null;
  personalEmail?: string | null;
  schoolEmail?: string | null;
  phone?: string | null;
  identityNumber?: string | null;
  note?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export type StudentFormPayload = Omit<
  StudentItem,
  'id' | 'departmentName' | 'createdAt' | 'updatedAt'
>;

export async function queryStudents(params?: {
  page?: number;
  perPage?: number;
  keyword?: string;
  departmentId?: number;
  status?: string;
}): Promise<PaginatedResponse<StudentItem>> {
  return get('/api/admin/students', params);
}

export async function createStudent(
  payload: StudentFormPayload,
): Promise<ApiResponse<StudentItem>> {
  return post('/api/admin/students', payload);
}

export async function updateStudent(
  id: number,
  payload: Partial<StudentFormPayload>,
): Promise<ApiResponse<StudentItem>> {
  return put(`/api/admin/students/${id}`, payload);
}

export async function deleteStudent(id: number): Promise<ApiResponse<void>> {
  return del(`/api/admin/students/${id}`);
}
