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
  notFound = false; // không xem được hồ sơ (không tồn tại, bị khoá, đã chặn nhau)
  matched = false;  // đã match thì hiện nút nhắn tin thay cho nút thích

  constructor(private route: ActivatedRoute,
              private router: Router,
              private location: Location,
              private userService: UserService,
              private matchesService: MatchesService,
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
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      this.id = id;
      this.user = undefined;
      this.images = [];
      this.notFound = false;
      this.matched = false;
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
    });
  }

  private loadExtra(id: number) {
    this.imageService.list(id).subscribe({
      next: images => {
        if (id === this.id) this.images = images;
      },
      error: err => this.toastr.error(errorMsg(err))
    });
    if (this.isMe || this.isAdmin) return;
    this.matchesService.matches(this.auth.userId).subscribe({
      next: users => {
        if (id === this.id) this.matched = users.some(u => u.id === id);
      },
      error: () => {} // không biết đã match chưa thì vẫn hiện nút thích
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
