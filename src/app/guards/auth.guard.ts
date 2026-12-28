import {Injectable} from '@angular/core';
import {CanActivate, Router, UrlTree} from '@angular/router';
import {AuthService} from "../services/auth.service";

// Chưa đăng nhập thì quay về trang giới thiệu
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private auth: AuthService, private router: Router) {
  }

  canActivate(): boolean | UrlTree {
    return this.auth.isLoggedIn() ? true : this.router.parseUrl('/');
  }
}

// Chỉ admin mới vào được
@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {

  constructor(private auth: AuthService, private router: Router) {
  }

  canActivate(): boolean | UrlTree {
    return this.auth.isLoggedIn() && this.auth.isAdmin ? true : this.router.parseUrl('/');
  }
}

// Các trang quẹt / match / chat chỉ dành cho người dùng, admin thì về trang quản trị
@Injectable({
  providedIn: 'root'
})
export class UserGuard implements CanActivate {

  constructor(private auth: AuthService, private router: Router) {
  }

  canActivate(): boolean | UrlTree {
    if (!this.auth.isLoggedIn()) return this.router.parseUrl('/');
    return this.auth.isAdmin ? this.router.parseUrl('/admin') : true;
  }
}
