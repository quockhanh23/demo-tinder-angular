import {Injectable} from '@angular/core';
import {catchError, debounceTime, EMPTY, Subject, switchMap} from "rxjs";
import {ConversationService} from "./conversation.service";
import {AuthService} from "./auth.service";

// Tổng số tin nhắn chưa đọc, hiện trên menu "Tin nhắn"
@Injectable({
  providedIn: 'root'
})
export class UnreadService {

  count = 0;
  private refresh$ = new Subject<void>();

  constructor(private conversationService: ConversationService, private auth: AuthService) {
    this.refresh$.pipe(
      debounceTime(300), // nhiều tin đến liên tiếp chỉ hỏi backend 1 lần
      switchMap(() => this.auth.isLoggedIn() && !this.auth.isAdmin
        ? this.conversationService.countAllUnread().pipe(catchError(() => EMPTY)) : EMPTY)
    ).subscribe(rs => this.count = rs.unread);
  }

  refresh() {
    this.refresh$.next();
  }
}
