import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {User} from "../models/user";
import {PageImpl} from "../models/page-impl";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrl;

// Like / dislike / thả tim / match / block / báo cáo
@Injectable({
  providedIn: 'root'
})
export class MatchesService {

  constructor(private http: HttpClient) {
  }

  like(idUserAction: number, idUserAffected: number): Observable<{ matched: boolean }> {
    return this.http.post<{ matched: boolean }>(`${API_URL}/actions/like`, null, {params: {idUserAction, idUserAffected}});
  }

  dislike(idUserAction: number, idUserAffected: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/actions/dislike`, null, {params: {idUserAction, idUserAffected}});
  }

  dropHeart(idUserAction: number, idUserAffected: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/actions/dropHeartMessage`, null, {params: {idUserAction, idUserAffected}});
  }

  // Những người đã thả tim cho mình
  hearts(idUser: number, page = 0, size = 50): Observable<PageImpl<User>> {
    return this.http.get<PageImpl<User>>(`${API_URL}/actions/getAllDropHeart`, {params: {idUser, page, size}});
  }

  matches(idUser: number, page = 0, size = 100): Observable<PageImpl<User>> {
    return this.http.get<PageImpl<User>>(`${API_URL}/matches/getAllMatch`, {params: {idUser, page, size}});
  }

  unmatch(idUser: number, idUserUnmatch: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/matches/unmatch`, {params: {idUser, idUserUnmatch}});
  }

  block(idUserAction: number, idUserAffected: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/blocks/addNewBlock`, {idUserAction, idUserAffected});
  }

  unblock(idUserAction: number, idUserAffected: number): Observable<void> {
    return this.http.put<void>(`${API_URL}/blocks/unBlock`, null, {params: {idUserAction, idUserAffected}});
  }

  blocked(idUser: number, page = 0, size = 50): Observable<PageImpl<User>> {
    return this.http.get<PageImpl<User>>(`${API_URL}/blocks/getAllBlocked`, {params: {idUser, page, size}});
  }

  report(idUserReport: number, idUserReported: number, reason: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/reports/addNewReport`, {idUserReport, idUserReported, reason});
  }
}
