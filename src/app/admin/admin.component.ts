import {Component, OnInit} from '@angular/core';
import {Subscription} from "rxjs";
import {ToastrService} from "ngx-toastr";
import {AdminService, Statistics} from "../services/admin.service";
import {AuthService} from "../services/auth.service";
import {User} from "../models/user";
import {Report} from "../models/report";
import {DEFAULT_AVATAR, errorMsg, label, REPORT_STATUSES, USER_STATUSES} from "../common/utils";

const PAGE_SIZE = 10;

// Trang admin: quản lý người dùng + xử lý báo cáo vi phạm
@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html'
})
export class AdminComponent implements OnInit {

  tab: 'users' | 'reports' = 'users';
  userStatuses = USER_STATUSES;
  reportStatuses = REPORT_STATUSES;
  defaultAvatar = DEFAULT_AVATAR;
  get myId() {
    return this.auth.userId;
  }

  stats?: Statistics;

  users: User[] = [];
  searchText = '';
  private appliedSearch = ''; // từ khoá đã bấm Tìm, dùng khi chuyển trang
  userPage = 0;
  userTotalPages = 0;

  reports: Report[] = [];
  reportStatus = 'PENDING';
  reportPage = 0;
  reportTotalPages = 0;
  reportsLoaded = false;

  // Đổi bộ lọc / chuyển trang nhanh: huỷ request cũ để kết quả về muộn không đè lên kết quả mới
  private usersSub?: Subscription;
  private reportsSub?: Subscription;

  constructor(private adminService: AdminService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.loadStats();
    this.loadUsers(0);
    this.loadReports(0);
  }

  loadStats() {
    this.adminService.statistics().subscribe({next: rs => this.stats = rs, error: this.showError});
  }

  private showError = (err: any) => {
    this.toastr.error(errorMsg(err));
  }

  search() {
    this.appliedSearch = this.searchText;
    this.loadUsers(0);
  }

  loadUsers(page: number) {
    this.usersSub?.unsubscribe();
    this.usersSub = this.adminService.users(this.appliedSearch, page, PAGE_SIZE).subscribe({next: rs => {
      this.users = rs.content;
      this.userPage = page;
      this.userTotalPages = rs.page.totalPages;
    }, error: this.showError});
  }

  changeStatus(user: User, status: string) {
    this.adminService.changeStatus(Number(user.id), status).subscribe({
      next: () => {
        user.status = status;
        this.toastr.success('Đã cập nhật trạng thái');
        this.loadStats();
        this.loadReports(this.reportPage); // khoá user thì backend đóng luôn các báo cáo về người đó
      },
      error: err => {
        this.toastr.error(errorMsg(err));
        this.loadUsers(this.userPage); // tải lại để select về giá trị cũ
      }
    });
  }

  loadReports(page: number) {
    this.reportsSub?.unsubscribe();
    this.reportsSub = this.adminService.reports(this.reportStatus, page, PAGE_SIZE).subscribe({next: rs => {
      // Vừa xử lý xong báo cáo cuối của trang cuối -> lùi về trang cuối còn dữ liệu
      if (rs.content.length === 0 && page > 0) {
        this.loadReports(Math.max(0, Math.min(page, rs.page.totalPages) - 1));
        return;
      }
      this.reports = rs.content;
      this.reportPage = page;
      this.reportTotalPages = rs.page.totalPages;
      this.reportsLoaded = true;
    }, error: this.showError});
  }

  // ban = true: khoá người bị báo cáo, false: bỏ qua báo cáo
  handle(report: Report, ban: boolean) {
    if (ban && !confirm(`Khoá tài khoản ${report.reportedUsername}?`)) return;
    this.adminService.handleReport(report.id, ban).subscribe({
      next: () => {
        this.toastr.success('Đã xử lý báo cáo');
        this.loadReports(this.reportPage);
        this.loadStats();
        if (ban) this.loadUsers(this.userPage);
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  statusLabel(status: string) {
    return label(REPORT_STATUSES, status);
  }
}
