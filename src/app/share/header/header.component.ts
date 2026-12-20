import {Component} from '@angular/core';
import {Router} from "@angular/router";
import {AuthService} from "../../services/auth.service";
import {WebSocketService} from "../../services/web-socket.service";
import {DEFAULT_AVATAR} from "../../common/utils";

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {

  defaultAvatar = DEFAULT_AVATAR;

  // Menu chính
  links = [
    {path: '/userList', icon: 'explore', label: 'Khám phá'},
    {path: '/matches', icon: 'favorite', label: 'Match'},
    {path: '/chat', icon: 'chat_bubble', label: 'Tin nhắn'},
    {path: '/profile', icon: 'person', label: 'Hồ sơ'},
    {path: '/setting', icon: 'tune', label: 'Cài đặt'},
    {path: '/blocked', icon: 'block', label: 'Đã chặn'},
  ];

  constructor(public auth: AuthService,
              private ws: WebSocketService,
              private router: Router) {
  }

  logout() {
    this.ws.disconnect();
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
