import {Injectable, NgZone} from '@angular/core';
import {Subject} from "rxjs";
import {ChatMessage} from "../models/chat-message";
import {User} from "../models/user";
import {environment} from "../../environments/environment";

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

/**
 * 1 kết nối WebSocket cho cả app, nhận 3 loại sự kiện:
 * tin nhắn mới, thông báo match, thông báo "đã xem".
 */
@Injectable({
  providedIn: 'root'
})
export class WebSocketService {

  private stompClient: any;
  private connectedUserId?: number;

  messages$ = new Subject<ChatMessage>();
  matches$ = new Subject<MatchEvent>();
  seen$ = new Subject<SeenEvent>();

  constructor(private zone: NgZone) {
  }

  connect(userId: number) {
    if (this.connectedUserId === userId && this.stompClient) return; // đã kết nối rồi
    this.disconnect();
    this.connectedUserId = userId;
    this.open(userId);
  }

  private open(userId: number) {
    const client = Stomp.over(new SockJS(environment.wsUrl));
    client.debug = () => {}; // tắt log của Stomp
    this.stompClient = client;
    client.connect({}, () => {
      this.subscribe(client, `/user/${userId}/queue/messages`, this.messages$);
      this.subscribe(client, `/user/${userId}/queue/matches`, this.matches$);
      this.subscribe(client, `/user/${userId}/queue/seen`, this.seen$);
    }, () => {
      // Mất kết nối (backend tắt / khởi động lại): thử lại sau 5 giây,
      // trừ khi đã đăng xuất hoặc đã kết nối bằng client khác
      setTimeout(() => {
        if (this.stompClient === client) this.open(userId);
      }, 5000);
    });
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
