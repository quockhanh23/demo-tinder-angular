import {Component, EventEmitter, Output} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {UserService} from "../../services/user.service";
import {User} from "../../models/user";
import {errorMsg, GENDERS} from "../../common/utils";

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {

  // Báo cho trang cha chuyển sang form đăng nhập
  @Output() registered = new EventEmitter<void>();

  user: User = {gender: 'MALE'};
  genders = GENDERS;
  loading = false;

  constructor(private userService: UserService, private toastr: ToastrService) {
  }

  register() {
    this.loading = true;
    const body = {...this.user, dateOfBird: this.user.dateOfBird || undefined};
    this.userService.register(body).subscribe({
      next: () => {
        this.loading = false;
        this.toastr.success('Đăng ký thành công, mời bạn đăng nhập');
        this.registered.emit();
      },
      error: err => {
        this.loading = false;
        this.toastr.error(errorMsg(err));
      }
    });
  }
}
