import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {PageImpl} from "../models/page-impl";
import {ChatMessage} from "../models/chat-message";
import {Conversation} from "../models/conversation";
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

  // Lấy cuộc trò chuyện giữa 2 người (chưa có thì backend tạo mới)
  getOrCreate(senderId: number, recipientId: number): Observable<Conversation> {
    return this.http.post<Conversation>(`${API_URL}/addConversation`, null, {params: {senderId, recipientId}});
  }

  // Tổng số tin chưa đọc (hiện trên menu)
  countAllUnread(): Observable<{ unread: number }> {
    return this.http.get<{ unread: number }>(`${API_URL}/countAllUnread`);
  }

  countUnread(idConversation: number, idUser: number): Observable<{ unread: number }> {
    return this.http.get<{ unread: number }>(`${API_URL}/countUnread`, {params: {idConversation, idUser}});
  }

  markSeen(idConversation: number, idUser: number): Observable<{ updated: number }> {
    return this.http.put<{ updated: number }>(`${API_URL}/markSeen`, null, {params: {idConversation, idUser}});
  }
}
