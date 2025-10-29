import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import {MatFormFieldModule, MatLabel} from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import {MatCardModule} from "@angular/material/card";
import {LoginComponent} from "./comp/auth/login/login.component";
import {RegisterComponent} from "./comp/auth/register/register.component";
import {DashboardComponent} from "./comp/dashboard/dashboard.component";
import {LandingPageComponent} from "./comp/landing-page/landing-page.component";
import {SidebarComponent} from "./comp/sidebar/sidebar.component";
import {EventDetailsComponent} from "./comp/event-details/event-details.component";
import {ModalComponent} from "./comp/modal/modal.component";
import {MyTicketsComponent} from "./comp/my-tickets/my-tickets.component";
import {EventsListComponent} from "./comp/events-list/events-list.component";
import {LoyaltyPointsComponent} from "./comp/loyalty-points/loyalty-points.component";
import {WishlistComponent} from "./comp/wishlist/wishlist.component";
import {PaidReservationsComponent} from "./comp/paid-reservations/paid-reservations.component";
import {AdminPanelComponent} from "./comp/admin-panel/admin-panel.component";
import {EditEventComponent} from "./comp/edit-event/edit-event.component";
import {PaymentSuccessComponent} from "./comp/payment-success/payment-success.component";
import {AdminUsersComponent} from "./comp/admin-users/admin-users.component";
import {UserDashboardComponent} from "./comp/user-dashboard/user-dashboard.component";



@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    DashboardComponent,
    LandingPageComponent,
    SidebarComponent,
    EventDetailsComponent,
    ModalComponent,
    MyTicketsComponent,
    EventsListComponent,
    LoyaltyPointsComponent,
    WishlistComponent,
    PaidReservationsComponent,
    AdminPanelComponent,
    EditEventComponent,
    PaymentSuccessComponent,
    AdminUsersComponent,
    UserDashboardComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    BrowserAnimationsModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatLabel
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
