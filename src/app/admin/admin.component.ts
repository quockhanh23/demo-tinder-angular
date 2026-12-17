import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {AdminService} from "../services/admin.service";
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

  users: User[] = [];
  searchText = '';
  userPage = 0;
  userTotalPages = 0;

  reports: Report[] = [];
  reportStatus = 'PENDING';
  reportPage = 0;
  reportTotalPages = 0;

  constructor(private adminService: AdminService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.loadUsers(0);
    this.loadReports(0);
  }

  loadUsers(page: number) {
    this.adminService.users(this.auth.userId, this.searchText, page, PAGE_SIZE).subscribe(rs => {
      this.users = rs.content;
      this.userPage = page;
      this.userTotalPages = rs.page.totalPages;
    });
  }

  changeStatus(user: User, status: string) {
    this.adminService.changeStatus(this.auth.userId, Number(user.id), status).subscribe({
      next: () => {
        user.status = status;
        this.toastr.success('Đã cập nhật trạng thái');
      },
      error: err => {
        this.toastr.error(errorMsg(err));
        this.loadUsers(this.userPage); // tải lại để select về giá trị cũ
      }
    });
  }

  loadReports(page: number) {
    this.adminService.reports(this.auth.userId, this.reportStatus, page, PAGE_SIZE).subscribe(rs => {
      this.reports = rs.content;
      this.reportPage = page;
      this.reportTotalPages = rs.page.totalPages;
    });
  }

  // ban = true: khoá người bị báo cáo, false: bỏ qua báo cáo
  handle(report: Report, ban: boolean) {
    if (ban && !confirm(`Khoá tài khoản ${report.reportedUsername}?`)) return;
    this.adminService.handleReport(this.auth.userId, report.id, ban).subscribe({
      next: () => {
        this.toastr.success('Đã xử lý báo cáo');
        this.loadReports(this.reportPage);
        if (ban) this.loadUsers(this.userPage);
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  statusLabel(status: string) {
    return label(REPORT_STATUSES, status);
  }
}
