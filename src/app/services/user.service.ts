import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {User} from "../models/user";
import {PageImpl} from "../models/page-impl";
import {LocationResponse} from "../models/location";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrl;

export interface LoginResponse {
  token: string;
  admin: boolean;
  user: User;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor(private http: HttpClient) {
  }

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/users/login`, {username, password});
  }

  // Huỷ token phía backend
  logout(): Observable<void> {
    return this.http.post<void>(`${API_URL}/users/logout`, null);
  }

  // Người kia có đang online không (đang mở kết nối WebSocket)
  isOnline(idUser: number): Observable<{ online: boolean }> {
    return this.http.get<{ online: boolean }>(`${API_URL}/users/isOnline`, {params: {idUser}});
  }

  register(user: User): Observable<void> {
    return this.http.post<void>(`${API_URL}/users/register`, user);
  }

  getDetail(idUser: number): Observable<User> {
    return this.http.get<User>(`${API_URL}/users/getDetailUser`, {params: {idUser}});
  }

  update(user: User): Observable<User> {
    return this.http.put<User>(`${API_URL}/users/updateUser`, user);
  }

  changePassword(body: { oldPassword: string, newPassword: string, confirmPassword: string }): Observable<User> {
    return this.http.put<User>(`${API_URL}/users/changePassword`, body);
  }

  // Danh sách gợi ý để quẹt
  discover(page: number, size: number): Observable<PageImpl<User>> {
    return this.http.get<PageImpl<User>>(`${API_URL}/users/getAllUserByCondition`, {params: {page, size}});
  }

  // ===== Địa chỉ (tỉnh / huyện / xã)
  provinces(): Observable<LocationResponse> {
    return this.http.get<LocationResponse>(`${API_URL}/address/getAllProvince`);
  }

  districts(idProvince: string): Observable<LocationResponse> {
    return this.http.get<LocationResponse>(`${API_URL}/address/getAllDistrict`, {params: {idProvince}});
  }

  wards(districtId: string): Observable<LocationResponse> {
    return this.http.get<LocationResponse>(`${API_URL}/address/getAllWard`, {params: {districtId}});
  }
}
