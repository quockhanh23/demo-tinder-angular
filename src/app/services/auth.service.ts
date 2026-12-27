import {Injectable} from '@angular/core';
import {User} from "../models/user";

// Lưu thông tin người đăng nhập trong localStorage
@Injectable({
  providedIn: 'root'
})
export class AuthService {

  get user(): User | null {
    const json = localStorage.getItem('user');
    return json ? JSON.parse(json) : null;
  }

  get userId(): number {
    return Number(this.user?.id);
  }

  // Token đăng nhập, gửi kèm mọi request (xem AuthInterceptor)
  get token(): string | null {
    return localStorage.getItem('token');
  }

  get isAdmin(): boolean {
    return localStorage.getItem('admin') === 'true';
  }

  isLoggedIn(): boolean {
    return this.user != null && this.token != null;
  }

  login(user: User, admin: boolean, token: string) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('admin', String(admin));
  }

  // Cập nhật lại thông tin sau khi sửa hồ sơ
  updateUser(user: User) {
    localStorage.setItem('user', JSON.stringify(user));
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('admin');
  }
}
