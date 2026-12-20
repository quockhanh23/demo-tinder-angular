import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {SettingService} from "../../services/setting.service";
import {AuthService} from "../../services/auth.service";
import {Setting} from "../../models/setting";
import {EDUCATIONS, errorMsg, GENDERS, HABITS} from "../../common/utils";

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

  constructor(private settingService: SettingService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.settingService.get(this.auth.userId).subscribe(s => {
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
    });
  }

  save() {
    const start = Number(this.setting.startAge) || 0;
    const end = Number(this.setting.endAge) || 0;
    if (start < 0 || end < 0 || (end > 0 && start > end)) {
      this.toastr.warning('Khoảng tuổi không hợp lệ');
      return;
    }
    this.setting.startAge = start;
    this.setting.endAge = end;
    this.setting.idUser = this.auth.userId;
    this.settingService.save(this.setting).subscribe({
      next: s => {
        this.setting.id = s.id;
        this.toastr.success('Đã lưu cài đặt');
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }
}
