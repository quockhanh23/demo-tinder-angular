import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {PageImpl} from "../models/page-impl";
import {ChatMessage} from "../models/chat-message";
import {ChatItem} from "../models/chat-item";
import {environment} from "../../environments/environment";

const API_URL = environment.apiUrl + '/conversations';

@Injectable({
  providedIn: 'root'
})
export class ConversationService {

  constructor(private http: HttpClient) {
  }

  // Tin nhắn của cuộc trò chuyện, trang 0 = các tin mới nhất
  getChatByConversation(idConversation: number, page: number, size: number): Observable<PageImpl<ChatMessage>> {
    return this.http.get<PageImpl<ChatMessage>>(`${API_URL}/getChatByConversation`, {params: {idConversation, page, size}});
  }

  // Danh sách chat: mọi người đã match, kèm id cuộc trò chuyện và số tin chưa đọc
  chatList(): Observable<ChatItem[]> {
    return this.http.get<ChatItem[]>(`${API_URL}/getChatList`);
  }

  // Tổng số tin chưa đọc (hiện trên menu)
  countAllUnread(): Observable<{ unread: number }> {
    return this.http.get<{ unread: number }>(`${API_URL}/countAllUnread`);
  }

  markSeen(idConversation: number): Observable<{ updated: number }> {
    return this.http.put<{ updated: number }>(`${API_URL}/markSeen`, null, {params: {idConversation}});
  }
}
