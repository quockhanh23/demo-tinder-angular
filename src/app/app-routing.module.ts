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
import {AdminGuard, AuthGuard} from "./guards/auth.guard";

const routes: Routes = [
  {path: '', component: IntroComponent},
  {path: 'userList', component: UserListComponent, canActivate: [AuthGuard]},
  {path: 'userDetail/:id', component: UserDetailComponent, canActivate: [AuthGuard]},
  {path: 'profile', component: ProfileComponent, canActivate: [AuthGuard]},
  {path: 'setting', component: SettingComponent, canActivate: [AuthGuard]},
  {path: 'matches', component: MatchesComponent, canActivate: [AuthGuard]},
  {path: 'blocked', component: BlockedComponent, canActivate: [AuthGuard]},
  {path: 'chat', component: ChatComponent, canActivate: [AuthGuard]},
  {path: 'chat/:id', component: ChatComponent, canActivate: [AuthGuard]},
  {path: 'admin', component: AdminComponent, canActivate: [AdminGuard]},
  {path: '**', redirectTo: ''}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
