import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {Location} from "@angular/common";
import {ToastrService} from "ngx-toastr";
import {UserService} from "../../services/user.service";
import {MatchesService} from "../../services/matches.service";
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
export class UserDetailComponent implements OnInit {

  user?: User;
  images: Image[] = [];
  id = 0;

  constructor(private route: ActivatedRoute,
              private router: Router,
              private location: Location,
              private userService: UserService,
              private matchesService: MatchesService,
              private imageService: ImageService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  get isMe() {
    return this.id === this.auth.userId;
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.id = Number(params.get('id'));
      this.userService.getDetail(this.id).subscribe({
        next: u => this.user = u,
        error: err => this.toastr.error(errorMsg(err))
      });
      this.imageService.list(this.id).subscribe(rs => this.images = rs.content);
    });
  }

  back() {
    this.location.back();
  }

  like() {
    this.matchesService.like(this.auth.userId, this.id).subscribe({
      next: rs => {
        if (!rs.matched) this.toastr.success('Đã thích ❤');
        this.back();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  dropHeart() {
    this.matchesService.dropHeart(this.auth.userId, this.id).subscribe({
      next: () => this.toastr.success('Đã thả tim ⭐'),
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  report() {
    const reason = prompt('Lý do báo cáo:');
    if (!reason) return;
    this.matchesService.report(this.auth.userId, this.id, reason).subscribe({
      next: () => this.toastr.success('Đã gửi báo cáo, admin sẽ xem xét'),
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  block() {
    if (!confirm('Chặn người này?')) return;
    this.matchesService.block(this.auth.userId, this.id).subscribe({
      next: () => {
        this.toastr.success('Đã chặn');
        this.router.navigate(['/userList']);
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
