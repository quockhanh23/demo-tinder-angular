import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {MatchesService} from "../../services/matches.service";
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
  loaded = false; // đã tải được ít nhất 1 lần
  failed = false;

  constructor(private matchesService: MatchesService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.failed = false;
    this.matchesService.blocked().subscribe({
      next: users => {
        this.users = users;
        this.loaded = true;
      },
      error: err => {
        this.failed = true;
        this.toastr.error(errorMsg(err));
      }
    });
  }

  unblock(user: User) {
    this.matchesService.unblock(Number(user.id)).subscribe({
      next: () => {
        this.toastr.success('Đã bỏ chặn');
        this.load();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
