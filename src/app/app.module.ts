import {NgModule} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import {DialogComponent} from './share/dialog/dialog.component';
import {MaterialModule} from "./material/material.module";
import {ToastrModule} from "ngx-toastr";
import {NgbModule} from '@ng-bootstrap/ng-bootstrap';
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
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {UserCardComponent} from "./user/user-card/user-card.component";
import {ProfileComponent} from "./user/profile/profile.component";
import {SettingComponent} from "./user/setting/setting.component";
import {MatchesComponent} from "./user/matches/matches.component";
import {BlockedComponent} from "./user/blocked/blocked.component";
import {AdminComponent} from "./admin/admin.component";

@NgModule({
  declarations: [
    AppComponent,
    DialogComponent,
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
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    BrowserAnimationsModule,
    MaterialModule,
    ToastrModule.forRoot({positionClass: 'toast-top-right', preventDuplicates: true, includeTitleDuplicates: true}),
    NgbModule
  ],
  providers: [
    {provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true}
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
}
