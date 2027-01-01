import {Injectable} from '@angular/core';
import {Router} from "@angular/router";
import {Subject} from "rxjs";
import {ToastrService} from "ngx-toastr";
import {WebSocketService} from "./web-socket.service";
import {ConversationService} from "./conversation.service";
import {AuthService} from "./auth.service";
import {ChatMessage} from "../models/chat-message";

interface PendingMessage extends ChatMessage {
  recipientId: number;
  afterId: number; // tin này nếu đã lưu thì có id lớn hơn số này
}

/**
 * Theo dõi tin nhắn đã gửi nhưng backend chưa phản hồi. Tin bị từ chối hoặc mất do rớt kết nối được giữ lại
 * làm bản nháp của cuộc trò chuyện đó, kể cả khi đã rời trang chat (chỉ giữ trong bộ nhớ, F5 là mất).
 */
@Injectable({
  providedIn: 'root'
})
export class OutboxService {

  draft$ = new Subject<void>(); // có bản nháp mới

  private pending: PendingMessage[] = [];
  private drafts = new Map<string, string>();

  constructor(private ws: WebSocketService,
              private conversationService: ConversationService,
              private auth: AuthService,
              private router: Router,
              private toastr: ToastrService) {
    this.ws.messages$.subscribe(msg => this.onMessage(msg));
    this.ws.errors$.subscribe(event => this.onRejected(event));
    this.ws.reconnected$.subscribe(() => this.checkLost());
  }

  sent(message: ChatMessage, recipientId: number, afterId: number) {
    this.dropOtherUsers();
    this.pending.push({...message, recipientId, afterId});
  }

  // Lấy bản nháp ra khỏi hộp (đã đưa vào ô nhập)
  takeDraft(idConversation: number): string {
    const key = this.key(idConversation);
    const text = this.drafts.get(key) || '';
    this.drafts.delete(key);
    return text;
  }

  // Backend gửi lại tin của mình = đã lưu xong
  private onMessage(msg: ChatMessage) {
    if (msg.senderId !== this.auth.userId) return;
    const i = this.pending.findIndex(p => p.idConversation === msg.idConversation && p.content === msg.content);
    if (i < 0) return;
    this.pending.splice(i, 1);
    // Các tin còn chờ được gửi sau tin này nên id phải lớn hơn
    this.pending.filter(p => p.idConversation === msg.idConversation)
      .forEach(p => p.afterId = Math.max(p.afterId, Number(msg.id)));
  }

  // Backend từ chối 1 tin. Mọi tab của mình đều nhận lỗi này -> chỉ tab đang chờ đúng tin đó xử lý và báo lỗi.
  private onRejected(event: { message: string, idConversation?: number | null, content?: string | null }) {
    this.dropOtherUsers();
    if (event.idConversation == null) {
      // Backend không đọc được tin (vd: dữ liệu hỏng) nên không biết tin nào: chỉ báo lỗi
      this.toastr.error(event.message);
      return;
    }
    const i = this.pending.findIndex(p => p.idConversation === event.idConversation && p.content === event.content);
    if (i < 0) return; // tin của tab khác
    const [failed] = this.pending.splice(i, 1);
    this.toastr.error(event.message);
    this.addDraft(failed);
    this.draft$.next();
  }

  // Vừa nối lại: kết nối cũ đã đứt nên các tin đang chờ sẽ không còn phản hồi.
  // Có trong lịch sử thì backend đã nhận, không có thì giữ lại làm bản nháp.
  private checkLost() {
    this.dropOtherUsers();
    const waiting = this.pending.slice();
    new Set(waiting.map(p => Number(p.idConversation))).forEach(id =>
      this.conversationService.getChatByConversation(id, 0, 100).subscribe({
        next: rs => this.keepLost(waiting.filter(p => p.idConversation === id), rs.content.slice().reverse()),
        error: () => {} // chưa kiểm tra được thì để lần nối lại sau
      }));
  }

  private keepLost(waiting: PendingMessage[], history: ChatMessage[]) {
    const lost = waiting.filter(p => {
      const at = this.pending.indexOf(p);
      if (at < 0) return false; // đã có phản hồi trong lúc chờ
      this.pending.splice(at, 1);
      const i = history.findIndex(m => m.senderId === p.senderId && m.content === p.content && Number(m.id) > p.afterId);
      if (i >= 0) history.splice(i, 1);
      return i < 0;
    });
    if (lost.length === 0) return;
    lost.forEach(p => this.addDraft(p));
    this.draft$.next();
    this.toastr.warning('Tin nhắn chưa gửi được do mất kết nối, nội dung đã được giữ trong ô nhập. Bấm để mở lại.',
      undefined, {timeOut: 8000})
      .onTap.subscribe(() => this.router.navigate(['/chat', lost[0].recipientId]));
  }

  private addDraft(message: ChatMessage) {
    const key = this.key(Number(message.idConversation));
    this.drafts.set(key, [this.drafts.get(key), message.content].filter(x => x).join(' '));
  }

  // Đã đăng xuất rồi đăng nhập tài khoản khác thì bỏ tin của người trước
  private dropOtherUsers() {
    this.pending = this.pending.filter(p => p.senderId === this.auth.userId);
  }

  private key(idConversation: number): string {
    return this.auth.userId + ':' + idConversation;
  }
}
