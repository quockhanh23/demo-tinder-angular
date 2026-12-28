import {Component, OnInit} from '@angular/core';
import {ToastrService} from "ngx-toastr";
import {UserService} from "../../services/user.service";
import {ImageService} from "../../services/image.service";
import {AuthService} from "../../services/auth.service";
import {User} from "../../models/user";
import {Image} from "../../models/image";
import {Location} from "../../models/location";
import {DEFAULT_AVATAR, EDUCATIONS, errorMsg, GENDERS, HABITS} from "../../common/utils";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // khớp giới hạn upload của backend

// Sửa hồ sơ của mình + album ảnh + đổi mật khẩu
@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html'
})
export class ProfileComponent implements OnInit {

  form: User = {};
  images: Image[] = [];
  provinces: Location[] = [];
  districts: Location[] = [];
  wards: Location[] = [];
  pw = {oldPassword: '', newPassword: '', confirmPassword: ''};
  changingPw = false; // đang gửi đổi mật khẩu, bấm đúp không gửi 2 lần
  uploading = false;
  loaded = false; // đã tải được hồ sơ
  failed = false;
  private hasDob = false; // hồ sơ đã có ngày sinh (tài khoản admin có thể không có)
  addressChanged = false; // người dùng có chọn lại địa chỉ không

  genders = GENDERS;
  educations = EDUCATIONS;
  habits = HABITS;
  defaultAvatar = DEFAULT_AVATAR;

  constructor(private userService: UserService,
              private imageService: ImageService,
              private auth: AuthService,
              private toastr: ToastrService) {
  }

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.failed = false;
    this.userService.getDetail(this.auth.userId).subscribe({next: u => {
      this.loaded = true;
      this.hasDob = !!u.dateOfBird;
      this.form = {
        ...u,
        // input type="date" cần dạng yyyy-MM-dd
        dateOfBird: u.dateOfBird ? u.dateOfBird.substring(0, 10) : '',
        provinceId: u.provinceId || '',
        districtId: u.districtId || '',
        wardId: u.wardId || '',
        educationLevel: u.educationLevel || '',
        smoke: u.smoke || '',
        drinkAlcohol: u.drinkAlcohol || '',
      };
      if (this.form.provinceId) this.loadDistricts();
      if (this.form.districtId) this.loadWards();
    }, error: err => {
      this.failed = true;
      this.showError(err);
    }});
    this.userService.provinces().subscribe({
      next: rs => this.provinces = rs.data,
      error: () => this.toastr.warning('Không tải được danh sách tỉnh/thành')
    });
    this.loadImages();
  }

  private showError = (err: any) => {
    this.toastr.error(errorMsg(err));
  }

  // ===== Địa chỉ: chọn tỉnh -> tải huyện, chọn huyện -> tải xã
  onProvinceChange() {
    this.addressChanged = true;
    this.form.districtId = '';
    this.form.wardId = '';
    this.districts = [];
    this.wards = [];
    if (this.form.provinceId) this.loadDistricts();
  }

  onDistrictChange() {
    this.addressChanged = true;
    this.form.wardId = '';
    this.wards = [];
    if (this.form.districtId) this.loadWards();
  }

  private loadDistricts() {
    const provinceId = this.form.provinceId;
    this.userService.districts(String(provinceId)).subscribe({
      // Đã chọn tỉnh khác trong lúc chờ -> bỏ kết quả cũ
      next: rs => {
        if (provinceId === this.form.provinceId) this.districts = rs.data;
      },
      error: this.showError
    });
  }

  private loadWards() {
    const districtId = this.form.districtId;
    this.userService.wards(String(districtId)).subscribe({
      next: rs => {
        if (districtId === this.form.districtId) this.wards = rs.data;
      },
      error: this.showError
    });
  }

  // Ghép tên xã, huyện, tỉnh thành địa chỉ đầy đủ để hiển thị
  private buildAddress(): string {
    const name = (list: Location[], id?: string) => list.find(x => x.id === id)?.name;
    return [name(this.wards, this.form.wardId), name(this.districts, this.form.districtId), name(this.provinces, this.form.provinceId)]
      .filter(x => x).join(', ');
  }

  save() {
    if (this.hasDob && !this.form.dateOfBird) {
      this.toastr.warning('Vui lòng nhập ngày sinh');
      return;
    }
    // Không đổi địa chỉ thì giữ nguyên địa chỉ cũ
    if (this.addressChanged) {
      this.form.address = this.buildAddress();
    }
    // Chưa từng có ngày sinh và để trống thì không gửi
    const body = {...this.form, dateOfBird: this.form.dateOfBird || undefined};
    this.userService.update(body).subscribe({
      next: u => {
        this.addressChanged = false;
        this.hasDob = !!u.dateOfBird;
        this.form.fullName = u.fullName; // backend đã bỏ dấu cách thừa
        this.auth.updateUser(u);
        this.toastr.success('Đã lưu hồ sơ');
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  // ===== Ảnh
  uploadAvatar(event: Event) {
    this.uploadFile(event, url => this.setAvatar(url));
  }

  // Chỉ gửi ảnh đại diện, không lưu kèm các ô đang sửa dở trong hồ sơ
  setAvatar(url?: string) {
    this.userService.update({avatar: url}).subscribe({
      next: u => {
        this.form.avatar = u.avatar;
        this.auth.updateUser(u);
        this.toastr.success('Đã đổi ảnh đại diện');
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  uploadPhoto(event: Event) {
    this.uploadFile(event, url => {
      this.imageService.add(url).subscribe({next: () => this.loadImages(), error: this.showError});
    });
  }

  deletePhoto(id?: number) {
    if (!id || !confirm('Xoá ảnh này?')) return;
    this.imageService.delete(id).subscribe({next: () => this.loadImages(), error: this.showError});
  }

  private loadImages() {
    this.imageService.list(this.auth.userId).subscribe({next: images => this.images = images, error: this.showError});
  }

  // Upload file đã chọn lên imgbb rồi gọi callback với link ảnh
  private uploadFile(event: Event, done: (url: string) => void) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_SIZE) {
      input.value = '';
      this.toastr.error('Ảnh tối đa 10MB');
      return;
    }
    this.uploading = true;
    this.imageService.upload(file).subscribe({
      next: url => {
        this.uploading = false;
        input.value = '';
        done(url);
      },
      error: err => {
        this.uploading = false;
        input.value = '';
        this.toastr.error(errorMsg(err));
      }
    });
  }

  // ===== Đổi mật khẩu
  changePassword() {
    if (this.changingPw) return;
    this.changingPw = true;
    this.userService.changePassword(this.pw).subscribe({
      next: () => {
        this.changingPw = false;
        this.toastr.success('Đã đổi mật khẩu');
        this.pw = {oldPassword: '', newPassword: '', confirmPassword: ''};
      },
      error: err => {
        this.changingPw = false;
        this.toastr.error(errorMsg(err));
      }
    });
  }
}
