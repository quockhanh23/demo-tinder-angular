import {Component, OnDestroy, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {catchError, map, Observable, of, switchMap, tap} from "rxjs";
import {UserService} from "../../services/user.service";
import {MatchesService} from "../../services/matches.service";
import {MatchNoticeService} from "../../services/match-notice.service";
import {AuthService} from "../../services/auth.service";
import {User} from "../../models/user";
import {errorMsg} from "../../common/utils";

// Các lỗi backend trả về khi người ĐANG HIỆN trên thẻ không còn thao tác được (MatchesServiceImpl)
const TARGET_ERRORS = [
  'Người dùng này hiện không hoạt động',
  'Không thể thao tác với người đã block / bị block',
  'Không thể thao tác với tài khoản này',
  'User không tồn tại',
  'Hai bạn đang match, hãy bỏ match trước', // đã match ở tab khác
];

// Bấm đúp ở trang trước (vd: Thích ở trang chi tiết) thì lần bấm thứ 2 có thể rơi trúng nút ở trang này
const OPEN_LOCK_MS = 500;

// Trang quẹt: hiện lần lượt từng người
@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.css']
})
export class UserListComponent implements OnInit, OnDestroy {

  users: User[] = [];
  loading = false;
  failed = false; // tải danh sách bị lỗi (khác với hết người phù hợp)
  busy = false; // đang gọi API like/dislike/chặn
  justOpened = true; // trang vừa mở, chưa nhận bấm nút (xem OPEN_LOCK_MS)
  private openTimer?: ReturnType<typeof setTimeout>;

  constructor(private userService: UserService,
              private matchesService: MatchesService,
              private matchNotice: MatchNoticeService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  // Tài khoản cũ chưa có ngày sinh: backend chỉ gợi ý người đủ 18 tuổi nên không ai thấy mình
  get missingDob(): boolean {
    const me = this.auth.user;
    return !!me && !this.auth.isAdmin && !me.dateOfBird;
  }

  // Khoá các nút hành động
  get locked(): boolean {
    return this.busy || this.justOpened;
  }

  get current(): User | undefined {
    return this.users[0];
  }

  ngOnInit(): void {
    this.openTimer = setTimeout(() => this.justOpened = false, OPEN_LOCK_MS);
    this.load();
  }

  ngOnDestroy(): void {
    clearTimeout(this.openTimer);
  }

  // Người đã like/dislike sẽ không còn trong danh sách nên luôn lấy trang 0
  load() {
    this.loading = true;
    this.failed = false;
    this.userService.discover(0, 10).subscribe({
      next: rs => {
        this.users = rs.content;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.failed = true;
        this.toastr.error(errorMsg(err));
      }
    });
  }

  like() {
    const user = this.current;
    if (!user) return;
    this.doAction(this.matchesService.like(Number(user.id)).pipe(
      tap(rs => {
        if (rs.matched) this.matchNotice.show(user);
      })
    ));
  }

  dislike() {
    this.doAction(this.matchesService.dislike(Number(this.current?.id)));
  }

  block() {
    if (!confirm(`Chặn ${this.current?.fullName || this.current?.username}?`)) return;
    this.doAction(this.matchesService.block(Number(this.current?.id)), 'Đã chặn');
  }

  // Thả tim: người kia sẽ thấy mình trong mục "Thả tim", vẫn ở lại thẻ hiện tại
  dropHeart() {
    this.matchesService.dropHeart(Number(this.current?.id)).subscribe({
      next: () => this.toastr.success('Đã thả tim ⭐'),
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  // Hoàn tác lượt quẹt gần nhất: đưa người đó về lại đầu danh sách
  undo() {
    if (this.busy) return;
    this.busy = true;
    this.matchesService.undo().pipe(
      // Lượt quẹt đã hoàn tác xong; người đó có thể không xem được nữa (đã chặn, bị khoá, tạm ẩn) -> null
      switchMap(rs => this.userService.getDetail(rs.idUserAffected).pipe(
        map(user => !user.status || user.status === 'ACTIVE' ? user : null),
        catchError(() => of(null))
      ))
    ).subscribe({
      next: user => {
        this.busy = false;
        if (!user) {
          this.toastr.info('Đã hoàn tác, nhưng người này không còn hiển thị với bạn (đã chặn, bị khoá hoặc đang tạm ẩn)');
          return;
        }
        this.users = [user, ...this.users.filter(u => u.id !== user.id)];
      },
      error: err => {
        this.busy = false;
        this.toastr.error(errorMsg(err));
      }
    });
  }

  report() {
    if (this.busy) return;
    const reason = prompt('Lý do báo cáo:');
    if (!reason) return;
    this.busy = true;
    this.matchesService.report(Number(this.current?.id), reason).subscribe({
      next: () => {
        this.busy = false;
        this.toastr.success('Đã gửi báo cáo, admin sẽ xem xét');
      },
      error: err => {
        this.busy = false;
        this.toastr.error(errorMsg(err));
      }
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
        // Server từ chối vì người này (vừa bị khoá, tạm ẩn, đã chặn mình...) -> bỏ qua thẻ này, không kẹt lại.
        // Lỗi do chính tài khoản mình (đang tạm ẩn...) thì giữ thẻ lại.
        if (err?.status === 400 && TARGET_ERRORS.includes(errorMsg(err))) {
          this.users.shift();
          if (this.users.length === 0) this.load();
        }
      }
    });
  }
}
