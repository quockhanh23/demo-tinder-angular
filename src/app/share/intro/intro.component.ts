import {Component, OnInit} from '@angular/core';
import {Router} from "@angular/router";
import {AuthService} from "../../services/auth.service";

@Component({
  selector: 'app-intro',
  templateUrl: './intro.component.html',
  styleUrls: ['./intro.component.css']
})
export class IntroComponent implements OnInit {

  checkLogin = true;
  checkRegister = false;

  constructor(private auth: AuthService, private router: Router) {
  }

  ngOnInit(): void {
    // Đã đăng nhập thì vào thẳng trang chính
    if (this.auth.isLoggedIn()) {
      this.router.navigate([this.auth.isAdmin ? '/admin' : '/userList']);
    }
  }

  isLogin() {
    this.checkLogin = true;
    this.checkRegister = false;
  }

  isRegister() {
    this.checkLogin = false;
    this.checkRegister = true;
  }
}
