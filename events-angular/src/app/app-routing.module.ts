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



const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'user-dashboard', component: UserDashboardComponent }, // User Dashboard
  { path: 'events-dashboard', component: UserDashboardComponent }, // Kept for backward compatibility
  { path: 'dashboard', component: DashboardComponent }, // Admin Dashboard
  { path: 'admin/dashboard', component: DashboardComponent }, // Admin Dashboard (alternative route)
  { path: 'admin/users', component: AdminUsersComponent }, // User Management
  { path: 'landing-page', component: LandingPageComponent },
  { path: 'event/:id', component: EventDetailsComponent },
  { path: 'my-reservations', component: MyTicketsComponent },
  { path: 'events', component: EventsListComponent },
  { path: 'loyalty', component: LoyaltyPointsComponent },
  { path: 'wishlist', component: WishlistComponent },
  { path: 'paid-reservations', component: PaidReservationsComponent },
  { path: 'admin-panel', component: AdminPanelComponent },
  { path: 'edit-event/:id', component: EditEventComponent },
  { path: 'payment-success', component: PaymentSuccessComponent },

  { path: '**', redirectTo: 'landing-page' }
];





@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
