import {Injectable} from '@angular/core';
import {HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest} from "@angular/common/http";
import {Router} from "@angular/router";
import {Observable, throwError} from "rxjs";
import {catchError} from "rxjs/operators";
import {AuthService} from "./auth.service";
import {WebSocketService} from "./web-socket.service";
import {ToastrService} from "ngx-toastr";
import {errorMsg} from "../common/utils";

/**
 * Gắn "Authorization: Bearer {token}" vào mọi request gửi backend.
 * Backend trả 401 (token hết hạn / tài khoản bị khoá) -> đăng xuất, về trang giới thiệu.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private auth: AuthService,
              private ws: WebSocketService,
              private toastr: ToastrService,
              private router: Router) {
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.auth.token;
    if (token) {
      req = req.clone({setHeaders: {Authorization: `Bearer ${token}`}});
    }
    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        // So token: bỏ qua 401 trả về muộn của phiên cũ khi đã đăng xuất / đăng nhập lại
        // Bỏ qua request đăng xuất: header tự dọn phiên, không cần báo lỗi "phiên hết hạn"
        if (err.status === 401 && token === this.auth.token && !req.url.endsWith('/users/logout')) {
          this.ws.disconnect();
          this.auth.logout();
          if (token) this.toastr.error(errorMsg(err)); // vd: "Tài khoản đã bị khoá"
          this.router.navigate(['/']);
        }
        return throwError(() => err);
      })
    );
  }
}
