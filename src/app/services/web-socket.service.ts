import {Injectable, NgZone} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Subject} from "rxjs";
import {ChatMessage} from "../models/chat-message";
import {User} from "../models/user";
import {environment} from "../../environments/environment";
import {AuthService} from "./auth.service";

// Thư viện SockJS + Stomp được nạp trong index.html
declare var SockJS: any;
declare var Stomp: any;

export interface MatchEvent {
  idConversation: number;
  matchedUser: User;
}

export interface SeenEvent {
  idConversation: number;
  seenBy: number;
}

export interface UnmatchEvent {
  idUser: number; // người vừa bỏ match / chặn / bỏ chặn với mình (do mình hoặc người đó làm)
}

export interface HeartEvent {
  fromUser: User;
}

/**
 * 1 kết nối WebSocket cho cả app, nhận các sự kiện:
 * tin nhắn mới, thông báo match / bỏ match, "đã xem", được thả tim, lỗi gửi tin nhắn.
 */
@Injectable({
  providedIn: 'root'
})
export class WebSocketService {

  private stompClient: any;
  private connectedUserId?: number;

  messages$ = new Subject<ChatMessage>();
  matches$ = new Subject<MatchEvent>();
  unmatches$ = new Subject<UnmatchEvent>();
  seen$ = new Subject<SeenEvent>();
  hearts$ = new Subject<HeartEvent>();
  // idConversation / content: tin bị từ chối (null nếu backend không đọc được tin)
  errors$ = new Subject<{ message: string, idConversation?: number | null, content?: string | null }>();
  reconnected$ = new Subject<void>(); // vừa nối lại sau khi mất kết nối -> cần tải bù dữ liệu

  constructor(private zone: NgZone, private auth: AuthService, private http: HttpClient) {
  }

  connect(userId: number) {
    if (this.connectedUserId === userId && this.stompClient) return; // đã kết nối rồi
    this.disconnect();
    this.connectedUserId = userId;
    this.open(userId);
  }

  private open(userId: number, isRetry = false) {
    const client = Stomp.over(new SockJS(environment.wsUrl));
    client.debug = () => {}; // tắt log của Stomp
    this.stompClient = client;
    // Backend kiểm tra token ở frame CONNECT
    client.connect({Authorization: `Bearer ${this.auth.token}`}, () => {
      this.subscribe(client, `/user/${userId}/queue/messages`, this.messages$);
      this.subscribe(client, `/user/${userId}/queue/matches`, this.matches$);
      this.subscribe(client, `/user/${userId}/queue/unmatches`, this.unmatches$);
      this.subscribe(client, `/user/${userId}/queue/seen`, this.seen$);
      this.subscribe(client, `/user/${userId}/queue/hearts`, this.hearts$);
      this.subscribe(client, `/user/${userId}/queue/errors`, this.errors$);
      if (isRetry) this.zone.run(() => this.reconnected$.next());
    }, () => {
      if (this.stompClient === client && this.auth.isLoggedIn()) this.checkSession();
      // Mất kết nối (backend tắt / khởi động lại): thử lại sau 5 giây,
      // trừ khi đã đăng xuất hoặc đã kết nối bằng client khác
      setTimeout(() => {
        if (this.stompClient === client && this.auth.isLoggedIn()) this.open(userId, true);
      }, 5000);
    });
  }

  // Bị ngắt có thể do tài khoản bị khoá / phiên hết hạn: gọi thử 1 API cần đăng nhập,
  // backend trả 401 thì AuthInterceptor báo lý do và đăng xuất. Lỗi khác (backend đang tắt) thì bỏ qua.
  private checkSession() {
    this.zone.run(() => this.http.get(`${environment.apiUrl}/users/isAdmin`).subscribe({error: () => {}}));
  }

  private subscribe(client: any, destination: string, subject: Subject<any>) {
    client.subscribe(destination, (message: any) => {
      // chạy trong NgZone để giao diện tự cập nhật
      this.zone.run(() => subject.next(JSON.parse(message.body)));
    });
  }

  // Trả về false nếu chưa kết nối được
  sendMessage(chatMessage: ChatMessage): boolean {
    if (!this.stompClient?.connected) return false;
    this.stompClient.send('/app/chat', {}, JSON.stringify(chatMessage));
    return true;
  }

  disconnect() {
    const client = this.stompClient;
    this.stompClient = null;
    this.connectedUserId = undefined;
    if (client?.connected) {
      client.disconnect();
    } else {
      client?.ws?.close(); // đang kết nối dở thì đóng hẳn socket
    }
  }
}
