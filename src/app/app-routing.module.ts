import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {IntroComponent} from "./share/intro/intro.component";
import {UserListComponent} from "./user/user-list/user-list.component";
import {UserDetailComponent} from "./user/user-detail/user-detail.component";
import {ProfileComponent} from "./user/profile/profile.component";
import {SettingComponent} from "./user/setting/setting.component";
import {MatchesComponent} from "./user/matches/matches.component";
import {BlockedComponent} from "./user/blocked/blocked.component";
import {ChatComponent} from "./chat/chat/chat.component";
import {AdminComponent} from "./admin/admin.component";
import {AdminGuard, AuthGuard, UserGuard} from "./guards/auth.guard";

const routes: Routes = [
  {path: '', component: IntroComponent},
  {path: 'userList', component: UserListComponent, canActivate: [UserGuard]},
  {path: 'userDetail/:id', component: UserDetailComponent, canActivate: [AuthGuard]},
  {path: 'profile', component: ProfileComponent, canActivate: [AuthGuard]},
  {path: 'setting', component: SettingComponent, canActivate: [UserGuard]},
  {path: 'matches', component: MatchesComponent, canActivate: [UserGuard]},
  {path: 'blocked', component: BlockedComponent, canActivate: [UserGuard]},
  // 1 route cha + route con không có component: đi từ /chat sang /chat/5 (và ngược lại) vẫn giữ nguyên ChatComponent,
  // không phải tải lại danh sách / mất ô tìm kiếm
  {
    path: 'chat', component: ChatComponent, canActivate: [UserGuard],
    children: [{path: '', children: []}, {path: ':id', children: []}]
  },
  {path: 'admin', component: AdminComponent, canActivate: [AdminGuard]},
  {path: '**', redirectTo: ''}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
