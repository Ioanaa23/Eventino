import { Component, OnInit } from '@angular/core';
import { AdminService, DashboardStats } from '../../services/admin.service';
import { AuthService } from '../../services/authservice';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  loading = true;
  error: string | null = null;
  isAdmin = false;

  constructor(
    private adminService: AdminService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Verifică dacă utilizatorul este admin
    this.isAdmin = this.authService.isAdmin();

    if (!this.isAdmin) {
      this.router.navigate(['/']);
      return;
    }

    this.loadDashboardStats();
  }

  loadDashboardStats(): void {
    this.loading = true;
    this.error = null;

    this.adminService.getDashboardStats().subscribe({
      next: (response) => {
        if (response.success) {
          this.stats = response.data;
        } else {
          this.error = response.message || 'Eroare la încărcarea statisticilor';
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Eroare la încărcarea dashboard-ului:', err);
        this.error = 'Nu s-au putut încărca statisticile. Vă rugăm să încercați din nou.';
        this.loading = false;
      }
    });
  }

  // Helper methods pentru vizualizări
  get totalRevenue(): number {
    return this.stats?.reservations.totalRevenue || 0;
  }

  get monthlyRevenue(): number {
    return this.stats?.reservations.monthlyRevenue || 0;
  }

  get averageReservationValue(): number {
    return this.stats?.reservations.averageReservationValue || 0;
  }

  get totalUsers(): number {
    return this.stats?.users.totalUsers || 0;
  }

  get activeUsers(): number {
    return this.stats?.users.activeUsers || 0;
  }

  get totalEvents(): number {
    return this.stats?.events.totalEvents || 0;
  }

  get upcomingEvents(): number {
    return this.stats?.events.upcomingEvents || 0;
  }

  // Calculează venitul maxim zilnic pentru a scala bara graficului
  getMaxDailyRevenue(): number {
    if (!this.stats?.reservations.dailyRevenue || this.stats.reservations.dailyRevenue.length === 0) {
      return 1;
    }
    return Math.max(...this.stats.reservations.dailyRevenue.map(d => d.revenue));
  }
}
