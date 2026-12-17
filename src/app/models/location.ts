// Dữ liệu tỉnh / huyện / xã
export interface Location {
  id: string;
  name: string;
}

export interface LocationResponse {
  data: Location[];
}
