import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {MatchesService} from "../../services/matches.service";
import {AuthService} from "../../services/auth.service";
import {User} from "../../models/user";
import {DEFAULT_AVATAR, errorMsg} from "../../common/utils";

// Danh sách người mình đã chặn
@Component({
  selector: 'app-blocked',
  templateUrl: './blocked.component.html'
})
export class BlockedComponent implements OnInit {

  users: User[] = [];
  defaultAvatar = DEFAULT_AVATAR;

  constructor(private matchesService: MatchesService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.matchesService.blocked(this.auth.userId).subscribe(rs => this.users = rs.content);
  }

  unblock(user: User) {
    this.matchesService.unblock(this.auth.userId, Number(user.id)).subscribe({
      next: () => {
        this.toastr.success('Đã bỏ chặn');
        this.load();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
