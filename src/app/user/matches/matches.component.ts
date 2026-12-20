import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {MatchesService} from "../../services/matches.service";
import {AuthService} from "../../services/auth.service";
import {User} from "../../models/user";
import {DEFAULT_AVATAR, errorMsg} from "../../common/utils";

// Danh sách người đã match + người đã thả tim cho mình
@Component({
  selector: 'app-matches',
  templateUrl: './matches.component.html'
})
export class MatchesComponent implements OnInit {

  matches: User[] = [];
  hearts: User[] = [];
  defaultAvatar = DEFAULT_AVATAR;

  constructor(private matchesService: MatchesService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.matchesService.matches(this.auth.userId).subscribe(rs => this.matches = rs.content);
    this.matchesService.hearts(this.auth.userId).subscribe(rs => this.hearts = rs.content);
  }

  isMatched(user: User): boolean {
    return this.matches.some(m => m.id === user.id);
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
