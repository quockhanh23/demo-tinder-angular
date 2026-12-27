import {Component, HostListener, OnInit} from '@angular/core';
import {Router} from "@angular/router";
import {ToastrService} from "ngx-toastr";
import {AuthService} from "./services/auth.service";
import {WebSocketService} from "./services/web-socket.service";
import {UserService} from "./services/user.service";
import {ChatMessage} from "./models/chat-message";

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {

  constructor(public auth: AuthService,
              private ws: WebSocketService,
              private userService: UserService,
              private toastr: ToastrService,
              private router: Router) {
  }

  ngOnInit(): void {
    // Đã đăng nhập từ trước (F5 trang) thì kết nối lại WebSocket
    if (this.auth.isLoggedIn()) {
      this.ws.connect(this.auth.userId);
    }

    // Thông báo "It's a match!" ở bất kỳ trang nào, bấm vào để mở chat
    this.ws.matches$.subscribe(event => {
      const name = event.matchedUser.fullName || event.matchedUser.username;
      this.toastr.success(`Bạn và ${name} đã thích nhau. Bấm để nhắn tin!`, "It's a match! 💘", {timeOut: 8000})
        .onTap.subscribe(() => this.router.navigate(['/chat', event.matchedUser.id]));
    });

    // Có người thả tim cho mình, bấm vào để xem hồ sơ người đó
    this.ws.hearts$.subscribe(event => {
      const name = event.fromUser.fullName || event.fromUser.username;
      this.toastr.info(`${name} vừa thả tim cho bạn ⭐`, 'Thả tim', {timeOut: 6000})
        .onTap.subscribe(() => this.router.navigate(['/userDetail', event.fromUser.id]));
    });

    this.ws.messages$.subscribe(msg => this.notifyMessage(msg));

    // Gửi tin nhắn thất bại (bị chặn, đã bỏ match...): backend báo lý do qua WebSocket
    this.ws.errors$.subscribe(event => this.toastr.error(event.message));
  }

  // Tab khác của trình duyệt vừa đăng xuất / đăng nhập (sự kiện này không bắn ở chính tab gây ra thay đổi)
  @HostListener('window:storage', ['$event'])
  onStorage(event: StorageEvent) {
    if (event.key !== 'token' && event.key !== null) return; // null = localStorage bị xoá hết
    if (this.auth.token) {
      if (event.newValue !== event.oldValue) this.reloadApp(); // tab kia đăng nhập phiên khác -> nạp lại theo phiên đó
    } else {
      this.ws.disconnect();
      this.router.navigate(['/']);
    }
  }

  reloadApp() {
    window.location.assign('/');
  }

  // Có tin nhắn mới khi đang ở trang khác, bấm vào để mở chat (ở trang chat đã có số chưa đọc trong danh sách)
  private notifyMessage(msg: ChatMessage) {
    const senderId = Number(msg.senderId);
    if (senderId === this.auth.userId || this.router.url.startsWith('/chat')) return;
    this.userService.getDetail(senderId).subscribe({
      next: user => {
        const text = msg.content || '';
        this.toastr.info(text.length > 80 ? text.slice(0, 80) + '...' : text, user.fullName || user.username, {timeOut: 6000})
          .onTap.subscribe(() => this.router.navigate(['/chat', senderId]));
      },
      error: () => {} // không xem được người gửi thì thôi, số chưa đọc trên menu vẫn cập nhật
    });
  }
}
