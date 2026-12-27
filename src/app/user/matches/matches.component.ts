import {Component, OnDestroy, OnInit} from '@angular/core';
import {merge, Subscription} from "rxjs";
import {ToastrService} from "ngx-toastr";
import {MatchesService} from "../../services/matches.service";
import {AuthService} from "../../services/auth.service";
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

  private sub?: Subscription;

  constructor(private matchesService: MatchesService,
              private ws: WebSocketService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.load();
    // Có match / thả tim mới, hoặc vừa nối lại sau khi mất kết nối -> cập nhật danh sách
    this.sub = merge(this.ws.matches$, this.ws.hearts$, this.ws.reconnected$).subscribe(() => this.load());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  load() {
    this.matchesService.matches(this.auth.userId).subscribe(users => this.matches = users);
    this.matchesService.hearts(this.auth.userId).subscribe(users => this.hearts = users);
    this.matchesService.likedBackIds().subscribe(ids => this.likedIds = new Set(ids));
  }

  isMatched(user: User): boolean {
    return this.matches.some(m => m.id === user.id);
  }

  isLiked(user: User): boolean {
    return this.likedIds.has(Number(user.id));
  }

  like(user: User) {
    this.matchesService.like(this.auth.userId, Number(user.id)).subscribe({
      next: rs => {
        if (!rs.matched) this.toastr.success('Đã thích ❤');
        this.load();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  unmatch(user: User) {
    if (!confirm(`Bỏ match với ${user.fullName || user.username}? Hai bạn sẽ không nhắn tin được nữa.`)) return;
    this.matchesService.unmatch(this.auth.userId, Number(user.id)).subscribe({
      next: () => {
        this.toastr.success('Đã bỏ match');
        this.load();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
