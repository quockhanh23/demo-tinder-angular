import {EMPTY, expand, Observable, reduce} from "rxjs";
import {PageImpl} from "../models/page-impl";

// Tải lần lượt mọi trang rồi gộp lại thành 1 danh sách
export function fetchAll<T>(fetch: (page: number) => Observable<PageImpl<T>>): Observable<T[]> {
  return fetch(0).pipe(
    expand(rs => rs.page.number + 1 < rs.page.totalPages ? fetch(rs.page.number + 1) : EMPTY),
    reduce((all, rs) => all.concat(rs.content), [] as T[])
  );
}

// Các danh sách lựa chọn dùng chung (value gửi lên backend, label hiển thị)
export interface Option {
  value: string;
  label: string;
}

export const GENDERS: Option[] = [
  {value: 'MALE', label: 'Nam'},
  {value: 'FEMALE', label: 'Nữ'},
  {value: 'OTHER', label: 'Khác'},
];

export const EDUCATIONS: Option[] = [
  {value: 'HIGH_SCHOOL', label: 'THPT'},
  {value: 'COLLEGE', label: 'Cao đẳng'},
  {value: 'UNIVERSITY', label: 'Đại học'},
  {value: 'POSTGRADUATE', label: 'Sau đại học'},
];

export const HABITS: Option[] = [
  {value: 'NO', label: 'Không'},
  {value: 'SOMETIMES', label: 'Thỉnh thoảng'},
  {value: 'YES', label: 'Thường xuyên'},
];

export const USER_STATUSES: Option[] = [
  {value: 'ACTIVE', label: 'Hoạt động'},
  {value: 'INACTIVE', label: 'Tạm ẩn'},
  {value: 'BANED', label: 'Bị khoá'},
  {value: 'DELETED', label: 'Đã xoá'},
];

export const REPORT_STATUSES: Option[] = [
  {value: 'PENDING', label: 'Chờ xử lý'},
  {value: 'RESOLVED', label: 'Đã khoá'},
  {value: 'REJECTED', label: 'Bỏ qua'},
];

export const DEFAULT_AVATAR = 'assets/images/avatar.svg';

// Lấy label từ value
export function label(options: Option[], value?: string): string {
  return options.find(o => o.value === value)?.label || '';
}

// Tính tuổi từ ngày sinh
export function age(dateOfBird?: string): number | null {
  if (!dateOfBird) return null;
  const dob = new Date(dateOfBird);
  const today = new Date();
  // Backend lưu ngày sinh lúc 00:00 UTC -> đọc theo UTC để không lệch 1 ngày ở múi giờ âm
  let years = today.getFullYear() - dob.getUTCFullYear();
  const notYetBirthday = today.getMonth() < dob.getUTCMonth()
    || (today.getMonth() === dob.getUTCMonth() && today.getDate() < dob.getUTCDate());
  if (notYetBirthday) years--;
  return years;
}

// Lấy câu thông báo lỗi từ response của backend
export function errorMsg(err: any): string {
  let body = err?.error;
  // Request dùng responseType 'text' (upload ảnh): body lỗi là chuỗi JSON chưa được đọc
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  // Lỗi validate từng field (@Valid): ghép chi tiết vào sau câu chung
  const fields = body?.fieldError ? Object.values(body.fieldError).join(', ') : '';
  const message = body?.message || 'Có lỗi xảy ra, vui lòng thử lại';
  return fields ? `${message}: ${fields}` : message;
}
