import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import {RegisterComponent} from "./comp/auth/register/register.component";
import {LoginComponent} from "./comp/auth/login/login.component";
import {DashboardComponent} from "./comp/dashboard/dashboard.component";
import {LandingPageComponent} from "./comp/landing-page/landing-page.component";
import {EventDetailsComponent} from "./comp/event-details/event-details.component";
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
import { authGuard } from './guards/auth.guard';
const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'user-dashboard', component: UserDashboardComponent, canActivate: [authGuard] }, 
  { path: 'events-dashboard', component: UserDashboardComponent, canActivate: [authGuard] }, 
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] }, 
  { path: 'admin/dashboard', component: DashboardComponent, canActivate: [authGuard] }, 
  { path: 'admin/users', component: AdminUsersComponent, canActivate: [authGuard] }, 
  { path: 'landing-page', component: LandingPageComponent },
  { path: 'event/:id', component: EventDetailsComponent },
  { path: 'my-reservations', component: MyTicketsComponent, canActivate: [authGuard] },
  { path: 'events', component: EventsListComponent, canActivate: [authGuard] },
  { path: 'loyalty', component: LoyaltyPointsComponent, canActivate: [authGuard] },
  { path: 'wishlist', component: WishlistComponent, canActivate: [authGuard] },
  { path: 'paid-reservations', component: PaidReservationsComponent, canActivate: [authGuard] },
  { path: 'admin-panel', component: AdminPanelComponent, canActivate: [authGuard] },
  { path: 'edit-event/:id', component: EditEventComponent, canActivate: [authGuard] },
  { path: 'payment-success', component: PaymentSuccessComponent, canActivate: [authGuard] },

  { path: '**', redirectTo: 'landing-page' }
];
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
