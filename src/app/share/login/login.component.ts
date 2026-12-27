import {Component} from '@angular/core';
import {Router} from "@angular/router";
import {ToastrService} from "ngx-toastr";
import {UserService} from "../../services/user.service";
import {AuthService} from "../../services/auth.service";
import {WebSocketService} from "../../services/web-socket.service";
import {errorMsg} from "../../common/utils";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  username = '';
  password = '';
  loading = false;

  constructor(private userService: UserService,
              private auth: AuthService,
              private ws: WebSocketService,
              private toastr: ToastrService,
              private router: Router) {
  }

  login() {
    if (!this.username || !this.password) {
      this.toastr.warning('Nhập tên đăng nhập và mật khẩu');
      return;
    }
    this.loading = true;
    this.userService.login(this.username, this.password).subscribe({
      next: rs => {
        this.auth.login(rs.user, rs.admin, rs.token);
        this.ws.connect(Number(rs.user.id));
        this.toastr.success('Đăng nhập thành công');
        this.router.navigate([rs.admin ? '/admin' : '/userList']);
      },
      error: err => {
        this.loading = false;
        this.toastr.error(errorMsg(err));
      }
    });
  }
}
