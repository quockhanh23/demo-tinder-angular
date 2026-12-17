import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {Observable} from "rxjs";
import {UserService} from "../../services/user.service";
import {MatchesService} from "../../services/matches.service";
import {AuthService} from "../../services/auth.service";
import {User} from "../../models/user";
import {errorMsg} from "../../common/utils";

// Trang quẹt: hiện lần lượt từng người
@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.css']
})
export class UserListComponent implements OnInit {

  users: User[] = [];
  loading = false;
  busy = false; // đang gọi API like/dislike/chặn

  constructor(private userService: UserService,
              private matchesService: MatchesService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  get current(): User | undefined {
    return this.users[0];
  }

  ngOnInit(): void {
    this.load();
  }

  // Người đã like/dislike sẽ không còn trong danh sách nên luôn lấy trang 0
  load() {
    this.loading = true;
    this.userService.discover(this.auth.userId, 0, 10).subscribe({
      next: rs => {
        this.users = rs.content;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.toastr.error(errorMsg(err));
      }
    });
  }

  like() {
    // Nếu match, thông báo sẽ đến qua WebSocket (xem AppComponent)
    this.doAction(this.matchesService.like(this.auth.userId, Number(this.current?.id)));
  }

  dislike() {
    this.doAction(this.matchesService.dislike(this.auth.userId, Number(this.current?.id)));
  }

  block() {
    if (!confirm(`Chặn ${this.current?.fullName || this.current?.username}?`)) return;
    this.doAction(this.matchesService.block(this.auth.userId, Number(this.current?.id)), 'Đã chặn');
  }

  // Thả tim: người kia sẽ thấy mình trong mục "Thả tim", vẫn ở lại thẻ hiện tại
  dropHeart() {
    this.matchesService.dropHeart(this.auth.userId, Number(this.current?.id)).subscribe({
      next: () => this.toastr.success('Đã thả tim ⭐'),
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  report() {
    const reason = prompt('Lý do báo cáo:');
    if (!reason) return;
    this.matchesService.report(this.auth.userId, Number(this.current?.id), reason).subscribe({
      next: () => this.toastr.success('Đã gửi báo cáo, admin sẽ xem xét'),
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  // Gọi API xong thì bỏ người hiện tại, hết danh sách thì tải thêm
  private doAction(request: Observable<any>, message?: string) {
    if (this.busy) return;
    this.busy = true;
    request.subscribe({
      next: () => {
        this.busy = false;
        if (message) this.toastr.success(message);
        this.users.shift();
        if (this.users.length === 0) this.load();
      },
      error: err => {
        this.busy = false;
        this.toastr.error(errorMsg(err));
      }
    });
  }
}
