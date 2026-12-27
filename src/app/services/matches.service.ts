import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {User} from "../models/user";
import {PageImpl} from "../models/page-impl";
import {environment} from "../../environments/environment";
import {fetchAll} from "../common/utils";

const API_URL = environment.apiUrl;
const PAGE_SIZE = 100; // tối đa backend cho phép mỗi trang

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

  // Hoàn tác lượt like / dislike gần nhất, trả về id người được hoàn tác
  undo(): Observable<{ idUserAffected: number }> {
    return this.http.post<{ idUserAffected: number }>(`${API_URL}/actions/undo`, null);
  }

  dropHeart(idUserAction: number, idUserAffected: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/actions/dropHeartMessage`, null, {params: {idUserAction, idUserAffected}});
  }

  // Id những người đã thả tim cho mình mà mình đã thích lại
  likedBackIds(): Observable<number[]> {
    return this.http.get<number[]>(`${API_URL}/actions/getLikedBackIds`);
  }

  // Những người đã thả tim cho mình
  hearts(idUser: number): Observable<User[]> {
    return fetchAll(page => this.http.get<PageImpl<User>>(`${API_URL}/actions/getAllDropHeart`, {params: {idUser, page, size: PAGE_SIZE}}));
  }

  matches(idUser: number): Observable<User[]> {
    return fetchAll(page => this.http.get<PageImpl<User>>(`${API_URL}/matches/getAllMatch`, {params: {idUser, page, size: PAGE_SIZE}}));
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

  blocked(idUser: number): Observable<User[]> {
    return fetchAll(page => this.http.get<PageImpl<User>>(`${API_URL}/blocks/getAllBlocked`, {params: {idUser, page, size: PAGE_SIZE}}));
  }

  report(idUserReport: number, idUserReported: number, reason: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/reports/addNewReport`, {idUserReport, idUserReported, reason});
  }
}
