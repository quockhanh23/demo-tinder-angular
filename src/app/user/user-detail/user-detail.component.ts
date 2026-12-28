import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {Location} from "@angular/common";
import {filter, merge, Subscription} from "rxjs";
import {ToastrService} from "ngx-toastr";
import {UserService} from "../../services/user.service";
import {MatchesService} from "../../services/matches.service";
import {MatchNoticeService} from "../../services/match-notice.service";
import {WebSocketService} from "../../services/web-socket.service";
import {ImageService} from "../../services/image.service";
import {AuthService} from "../../services/auth.service";
import {User} from "../../models/user";
import {Image} from "../../models/image";
import {errorMsg} from "../../common/utils";

// Xem hồ sơ + album của 1 người
@Component({
  selector: 'app-user-detail',
  templateUrl: './user-detail.component.html',
  styleUrls: ['./user-detail.component.css']
})
export class UserDetailComponent implements OnInit, OnDestroy {

  user?: User;
  images: Image[] = [];
  id = 0;
  notFound = false; // không xem được hồ sơ (không tồn tại, bị khoá, đã chặn nhau)
  matched = false;  // đã match thì hiện nút nhắn tin thay cho nút thích
  busy = false;     // đang gửi thích / thả tim / báo cáo / chặn, bấm đúp không gửi 2 lần

  private subs: Subscription[] = [];
  private matchedSub?: Subscription;

  constructor(private route: ActivatedRoute,
              private router: Router,
              private location: Location,
              private userService: UserService,
              private matchesService: MatchesService,
              private matchNotice: MatchNoticeService,
              private ws: WebSocketService,
              private imageService: ImageService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  // Admin chỉ xem hồ sơ, không thích / thả tim được
  get isAdmin() {
    return this.auth.isAdmin;
  }

  get isMe() {
    return this.id === this.auth.userId;
  }

  ngOnInit(): void {
    // Vừa match / hết match với người đang xem, hoặc vừa nối lại WebSocket (có thể đã lỡ sự kiện) -> đổi nút theo
    this.subs.push(merge(
      this.ws.matches$.pipe(filter(e => e.matchedUser.id === this.id)),
      this.ws.unmatches$.pipe(filter(e => e.idUser === this.id)),
      this.ws.reconnected$
    ).subscribe(() => {
      if (this.user) this.loadMatched();
    }));
    this.subs.push(this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      this.id = id;
      this.user = undefined;
      this.images = [];
      this.notFound = false;
      this.matched = false;
      this.busy = false;
      this.userService.getDetail(id).subscribe({
        next: u => {
          if (id !== this.id) return; // đã chuyển sang hồ sơ khác
          this.user = u;
          this.loadExtra(id);
        },
        error: err => {
          if (id !== this.id) return;
          this.notFound = true;
          this.toastr.error(errorMsg(err));
        }
      });
    }));
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
    this.matchedSub?.unsubscribe();
  }

  private loadExtra(id: number) {
    this.imageService.list(id).subscribe({
      next: images => {
        if (id === this.id) this.images = images;
      },
      error: err => this.toastr.error(errorMsg(err))
    });
    this.loadMatched();
  }

  private loadMatched() {
    if (this.isMe || this.isAdmin) return;
    const id = this.id;
    this.matchedSub?.unsubscribe(); // hỏi lại liên tiếp thì chỉ lấy kết quả mới nhất
    this.matchedSub = this.matchesService.isMatched(id).subscribe({
      next: rs => {
        if (id === this.id) this.matched = rs.matched;
      },
      error: () => {} // không biết đã match chưa thì vẫn hiện nút thích
    });
  }

  back() {
    // navigationId = 1: trang đầu tiên của app (mở bằng link trực tiếp hoặc vừa F5),
    // lùi lại có thể ra khỏi app -> về trang chính
    const state = this.location.getState() as { navigationId?: number } | null;
    if ((state?.navigationId || 1) > 1) {
      this.location.back();
    } else {
      this.router.navigate([this.isAdmin ? '/admin' : '/userList']);
    }
  }

  like() {
    if (this.busy) return;
    this.busy = true;
    this.matchesService.like(this.id).subscribe({
      next: rs => {
        if (rs.matched && this.user) this.matchNotice.show(this.user);
        else this.toastr.success('Đã thích ❤');
        this.back(); // giữ nút khoá tới khi rời trang, tránh lùi 2 lần
      },
      error: err => this.actionFailed(err)
    });
  }

  dropHeart() {
    if (this.busy) return;
    this.busy = true;
    this.matchesService.dropHeart(this.id).subscribe({
      next: () => {
        this.busy = false;
        this.toastr.success('Đã thả tim ⭐');
      },
      error: err => this.actionFailed(err)
    });
  }

  report() {
    if (this.busy) return;
    const reason = prompt('Lý do báo cáo:');
    if (!reason) return;
    this.busy = true;
    this.matchesService.report(this.id, reason).subscribe({
      next: () => {
        this.busy = false;
        this.toastr.success('Đã gửi báo cáo, admin sẽ xem xét');
      },
      error: err => this.actionFailed(err)
    });
  }

  block() {
    if (this.busy || !confirm('Chặn người này?')) return;
    this.busy = true;
    this.matchesService.block(this.id).subscribe({
      next: () => {
        this.toastr.success('Đã chặn');
        this.router.navigate(['/userList']);
      },
      error: err => this.actionFailed(err)
    });
  }

  private actionFailed(err: any) {
    this.busy = false;
    this.toastr.error(errorMsg(err));
  }
}
