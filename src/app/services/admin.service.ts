import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {User} from "../models/user";
import {Report} from "../models/report";
import {PageImpl} from "../models/page-impl";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrl + '/admins';

export interface Statistics {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  totalMatches: number;
  pendingReports: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  constructor(private http: HttpClient) {
  }

  statistics(): Observable<Statistics> {
    return this.http.get<Statistics>(`${API_URL}/statistics`);
  }

  users(idAdmin: number, searchText: string, page: number, size: number): Observable<PageImpl<User>> {
    return this.http.get<PageImpl<User>>(`${API_URL}/getAllUser`, {params: {idAdmin, searchText, page, size}});
  }

  changeStatus(idAdmin: number, idUser: number, action: string): Observable<void> {
    return this.http.put<void>(`${API_URL}/action`, null, {params: {idAdmin, idUser, action}});
  }

  reports(idAdmin: number, status: string, page: number, size: number): Observable<PageImpl<Report>> {
    return this.http.get<PageImpl<Report>>(`${API_URL}/getAllReport`, {params: {idAdmin, status, page, size}});
  }

  handleReport(idAdmin: number, idReport: number, ban: boolean): Observable<void> {
    return this.http.put<void>(`${API_URL}/handleReport`, null, {params: {idAdmin, idReport, ban}});
  }
}
