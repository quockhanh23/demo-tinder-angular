import {Component, OnDestroy, OnInit} from '@angular/core';
import {forkJoin, merge, Subscription} from "rxjs";
import {ToastrService} from "ngx-toastr";
import {MatchesService} from "../../services/matches.service";
import {WebSocketService} from "../../services/web-socket.service";
import {User} from "../../models/user";
import {DEFAULT_AVATAR, errorMsg} from "../../common/utils";

// Danh sách người đã match + người đã thả tim cho mình
@Component({
  selector: 'app-matches',
  templateUrl: './matches.component.html'
})
export class MatchesComponent implements OnInit, OnDestroy {

  matches: User[] = [];
  hearts: User[] = [];
  likedIds = new Set<number>(); // những người đã thả tim cho mình mà mình đã thích lại
  defaultAvatar = DEFAULT_AVATAR;
  loaded = false; // đã tải được ít nhất 1 lần (chưa tải được thì không hiện "chưa có match")
  failed = false;

  private sub?: Subscription;
  private loadSub?: Subscription;

  constructor(private matchesService: MatchesService,
              private ws: WebSocketService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.load();
    // Có match / thả tim mới, hoặc vừa nối lại sau khi mất kết nối -> cập nhật danh sách
    this.sub = merge(this.ws.matches$, this.ws.hearts$, this.ws.reconnected$).subscribe(() => this.load());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.loadSub?.unsubscribe();
  }

  load() {
    this.failed = false;
    this.loadSub?.unsubscribe(); // tải lại liên tiếp thì chỉ lấy kết quả mới nhất
    this.loadSub = forkJoin({
      matches: this.matchesService.matches(),
      hearts: this.matchesService.hearts(),
      likedIds: this.matchesService.likedBackIds()
    }).subscribe({
      next: rs => {
        this.matches = rs.matches;
        this.hearts = rs.hearts;
        this.likedIds = new Set(rs.likedIds);
        this.loaded = true;
      },
      error: err => {
        this.failed = true;
        this.toastr.error(errorMsg(err));
      }
    });
  }

  isMatched(user: User): boolean {
    return this.matches.some(m => m.id === user.id);
  }

  isLiked(user: User): boolean {
    return this.likedIds.has(Number(user.id));
  }

  like(user: User) {
    this.matchesService.like(Number(user.id)).subscribe({
      next: rs => {
        if (!rs.matched) this.toastr.success('Đã thích ❤');
        this.load();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  unmatch(user: User) {
    if (!confirm(`Bỏ match với ${user.fullName || user.username}? Hai bạn sẽ không nhắn tin được nữa.`)) return;
    this.matchesService.unmatch(Number(user.id)).subscribe({
      next: () => {
        this.toastr.success('Đã bỏ match');
        this.load();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
