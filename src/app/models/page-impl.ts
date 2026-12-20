// Dữ liệu phân trang backend trả về
export interface PageImpl<T = any> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}
