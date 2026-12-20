import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {Setting} from "../models/setting";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrl + '/settings';

@Injectable({
  providedIn: 'root'
})
export class SettingService {

  constructor(private http: HttpClient) {
  }

  // Chưa có setting thì backend trả về null
  get(idUser: number): Observable<Setting | null> {
    return this.http.get<Setting | null>(`${API_URL}/getSetting`, {params: {idUser}});
  }

  // Backend tự tạo mới hoặc cập nhật
  save(setting: Setting): Observable<Setting> {
    return this.http.post<Setting>(`${API_URL}/addNewSetting`, setting);
  }
}
