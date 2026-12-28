import {NgModule} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import {ToastrModule} from "ngx-toastr";
import {FooterComponent} from './share/footer/footer.component';
import {HeaderComponent} from './share/header/header.component';
import {IntroComponent} from './share/intro/intro.component';
import {LoginComponent} from './share/login/login.component';
import {RegisterComponent} from './share/register/register.component';
import {UserListComponent} from './user/user-list/user-list.component';
import {UserDetailComponent} from "./user/user-detail/user-detail.component";
import {ChatComponent} from './chat/chat/chat.component';
import {HTTP_INTERCEPTORS, HttpClientModule} from "@angular/common/http";
import {AuthInterceptor} from "./services/auth.interceptor";
import {FormsModule} from "@angular/forms";
import {UserCardComponent} from "./user/user-card/user-card.component";
import {ProfileComponent} from "./user/profile/profile.component";
import {SettingComponent} from "./user/setting/setting.component";
import {MatchesComponent} from "./user/matches/matches.component";
import {BlockedComponent} from "./user/blocked/blocked.component";
import {AdminComponent} from "./admin/admin.component";
import {AvatarFallbackDirective} from "./share/avatar-fallback.directive";

@NgModule({
  declarations: [
    AppComponent,
    FooterComponent,
    HeaderComponent,
    IntroComponent,
    LoginComponent,
    RegisterComponent,
    UserDetailComponent,
    UserListComponent,
    ChatComponent,
    UserCardComponent,
    ProfileComponent,
    SettingComponent,
    MatchesComponent,
    BlockedComponent,
    AdminComponent,
    AvatarFallbackDirective,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    BrowserAnimationsModule,
    ToastrModule.forRoot({positionClass: 'toast-top-right', preventDuplicates: true, includeTitleDuplicates: true})
  ],
  providers: [
    {provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true}
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
}
