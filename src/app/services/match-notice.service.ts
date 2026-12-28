import {Injectable} from '@angular/core';
import {Router} from "@angular/router";
import {ToastrService} from "ngx-toastr";
import {User} from "../models/user";

/**
 * Thông báo "It's a match!", bấm vào để mở chat.
 * Người vừa bấm Thích được báo từ kết quả API (WebSocket có thể đang mất kết nối), sau đó sự kiện WebSocket
 * cũng tới: nội dung giống hệt nhau nên toastr (preventDuplicates) chỉ hiện 1 thông báo.
 */
@Injectable({
  providedIn: 'root'
})
export class MatchNoticeService {

  constructor(private toastr: ToastrService, private router: Router) {
  }

  show(user: User) {
    const name = user.fullName || user.username;
    this.toastr.success(`Bạn và ${name} đã thích nhau. Bấm để nhắn tin!`, "It's a match! 💘", {timeOut: 8000})
      .onTap.subscribe(() => this.router.navigate(['/chat', user.id]));
  }
}
