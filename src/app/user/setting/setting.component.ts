import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {SettingService} from "../../services/setting.service";
import {AuthService} from "../../services/auth.service";
import {Setting} from "../../models/setting";
import {EDUCATIONS, errorMsg, GENDERS, HABITS} from "../../common/utils";

const MIN_AGE = 18;  // khớp giới hạn của backend
const MAX_AGE = 120; // khớp giới hạn của backend

// Tiêu chí lọc người ở trang Khám phá
@Component({
  selector: 'app-setting',
  templateUrl: './setting.component.html'
})
export class SettingComponent implements OnInit {

  // Giá trị mặc định khi chưa có setting
  setting: Setting = {
    startAge: 18, endAge: 0, gender: '', sameProvince: false,
    educationLevel: '', smoke: '', drinkAlcohol: ''
  };

  genders = GENDERS;
  educations = EDUCATIONS;
  habits = HABITS;
  // Chưa tải được cài đặt thì không hiện form: bấm Lưu lúc đó sẽ ghi đè cài đặt cũ bằng giá trị mặc định
  loaded = false;
  failed = false;

  constructor(private settingService: SettingService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  // Mình chưa khai báo tỉnh thì backend không lọc theo tỉnh được
  get missingProvince(): boolean {
    return !this.auth.user?.provinceId;
  }

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.failed = false;
    this.settingService.get().subscribe({next: s => {
      this.loaded = true;
      if (s) {
        // null từ DB -> '' để select hiển thị "Tất cả"
        this.setting = {
          ...s,
          gender: s.gender || '',
          educationLevel: s.educationLevel || '',
          smoke: s.smoke || '',
          drinkAlcohol: s.drinkAlcohol || '',
        };
      }
    }, error: err => {
      this.failed = true;
      this.toastr.error(errorMsg(err));
    }});
  }

  save() {
    // Để trống ô "Từ" = lấy mức tối thiểu 18
    const start = Number(this.setting.startAge) || MIN_AGE;
    const end = Number(this.setting.endAge) || 0;
    if (start < MIN_AGE) {
      this.toastr.warning('Tuổi bắt đầu tối thiểu là ' + MIN_AGE);
      return;
    }
    if (end < 0 || (end > 0 && start > end)) {
      this.toastr.warning('Khoảng tuổi không hợp lệ');
      return;
    }
    if (start > MAX_AGE || end > MAX_AGE) {
      this.toastr.warning('Tuổi tối đa là ' + MAX_AGE);
      return;
    }
    this.setting.startAge = start;
    this.setting.endAge = end;
    this.settingService.save(this.setting).subscribe({
      next: s => {
        this.setting.id = s.id;
        // Backend lưu tuổi là số nguyên (18.5 -> 18): hiện đúng giá trị đã lưu
        this.setting.startAge = s.startAge;
        this.setting.endAge = s.endAge;
        this.toastr.success('Đã lưu cài đặt');
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
