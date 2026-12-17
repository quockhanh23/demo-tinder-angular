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

  get isAdmin(): boolean {
    return localStorage.getItem('admin') === 'true';
  }

  isLoggedIn(): boolean {
    return this.user != null;
  }

  login(user: User, admin: boolean) {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('admin', String(admin));
  }

  // Cập nhật lại thông tin sau khi sửa hồ sơ
  updateUser(user: User) {
    localStorage.setItem('user', JSON.stringify(user));
  }

  logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('admin');
  }
}
