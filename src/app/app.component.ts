import {Component, OnInit} from '@angular/core';
import {Router} from "@angular/router";
import {ToastrService} from "ngx-toastr";
import {AuthService} from "./services/auth.service";
import {WebSocketService} from "./services/web-socket.service";

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {

  constructor(public auth: AuthService,
              private ws: WebSocketService,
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
  }
}
