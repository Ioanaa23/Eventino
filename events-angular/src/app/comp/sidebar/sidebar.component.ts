import { Component } from '@angular/core';
import { AuthService } from '../../services/authservice';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  isClosed = false;

  constructor(public authService: AuthService) {}

  toggleSidebar() {
    this.isClosed = !this.isClosed;
  }

  logout() {
    this.authService.logout();
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }
}
