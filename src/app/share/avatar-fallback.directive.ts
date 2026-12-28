import {Directive, ElementRef, HostListener} from '@angular/core';
import {DEFAULT_AVATAR} from "../common/utils";

// Link ảnh đại diện hỏng / không tải được -> hiện ảnh mặc định thay cho biểu tượng ảnh vỡ
@Directive({
  selector: 'img[appAvatarFallback]'
})
export class AvatarFallbackDirective {

  constructor(private el: ElementRef<HTMLImageElement>) {
  }

  @HostListener('error')
  onError() {
    const img = this.el.nativeElement;
    // Ảnh mặc định cũng lỗi thì thôi, tránh lặp vô hạn
    if (!img.src.endsWith(DEFAULT_AVATAR)) img.src = DEFAULT_AVATAR;
  }
}
