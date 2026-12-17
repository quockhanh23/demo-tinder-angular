import {Component, Input} from '@angular/core';
import {User} from "../../models/user";
import {age, DEFAULT_AVATAR, EDUCATIONS, GENDERS, HABITS, label} from "../../common/utils";

// Thẻ hiển thị hồ sơ 1 người (dùng ở trang Khám phá và Chi tiết)
@Component({
  selector: 'app-user-card',
  templateUrl: './user-card.component.html'
})
export class UserCardComponent {

  @Input() user!: User;

  defaultAvatar = DEFAULT_AVATAR;

  get age() {
    return age(this.user.dateOfBird);
  }

  get gender() {
    return label(GENDERS, this.user.gender);
  }

  get education() {
    return label(EDUCATIONS, this.user.educationLevel);
  }

  get smoke() {
    return label(HABITS, this.user.smoke);
  }

  get drink() {
    return label(HABITS, this.user.drinkAlcohol);
  }
}
