import {Component, OnDestroy, OnInit} from '@angular/core';
import {NavigationEnd, Router} from "@angular/router";
import {filter, merge, Subscription} from "rxjs";
import {AuthService} from "../../services/auth.service";
import {WebSocketService} from "../../services/web-socket.service";
import {UserService} from "../../services/user.service";
import {UnreadService} from "../../services/unread.service";
import {DEFAULT_AVATAR} from "../../common/utils";

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit, OnDestroy {

  defaultAvatar = DEFAULT_AVATAR;

  // Admin chỉ quản trị, không thích / match / chat nên ẩn các mục đó
  get links() {
    return this.auth.isAdmin ? this.adminLinks : this.userLinks;
  }

  private adminLinks = [
    {path: '/profile', icon: 'person', label: 'Hồ sơ'},
  ];

  // Menu chính
  private userLinks = [
    {path: '/userList', icon: 'explore', label: 'Khám phá'},
    {path: '/matches', icon: 'favorite', label: 'Match'},
    {path: '/chat', icon: 'chat_bubble', label: 'Tin nhắn'},
    {path: '/profile', icon: 'person', label: 'Hồ sơ'},
    {path: '/setting', icon: 'tune', label: 'Cài đặt'},
    {path: '/blocked', icon: 'block', label: 'Đã chặn'},
  ];

  private sub?: Subscription;

  constructor(public auth: AuthService,
              public unread: UnreadService,
              private ws: WebSocketService,
              private userService: UserService,
              private router: Router) {
  }

  ngOnInit(): void {
    this.unread.count = 0; // có thể còn số của người đăng nhập trước
    this.unread.refresh();
    // Có tin mới, vừa match, mình vừa đọc tin ở tab khác, vừa hết match với ai đó, vừa nối lại WebSocket, hoặc chuyển trang (có thể vừa chặn / bỏ match) -> đếm lại
    this.sub = merge(
      this.ws.messages$,
      this.ws.matches$, // match lại: tin chưa đọc cũ của cuộc trò chuyện được tính lại
      this.ws.unmatches$,
      this.ws.seen$.pipe(filter(e => e.seenBy === this.auth.userId)),
      this.ws.reconnected$,
      this.router.events.pipe(filter(e => e instanceof NavigationEnd))
    ).subscribe(() => this.unread.refresh());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  logout() {
    this.ws.disconnect();
    const clear = () => {
      this.auth.logout();
      this.router.navigate(['/']);
    };
    this.userService.logout().subscribe({next: clear, error: clear});
  }
}
