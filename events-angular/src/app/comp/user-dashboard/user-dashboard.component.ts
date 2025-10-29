import { Component, OnInit } from '@angular/core';
import { EventService, Event } from '../../services/eventservice';
import { WishlistService } from '../../services/wishlistservice';
import { ModalService } from '../../services/modalservice';
import { AuthService } from '../../services/authservice';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {
  upcomingEvents: Event[] = [];
  loading = true;
  userName = '';

  constructor(
    private eventService: EventService,
    private wishlistService: WishlistService,
    private modal: ModalService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadUserData();
    this.loadUpcomingEvents();
  }

  loadUserData(): void {
    // Try to get user from observable
    this.authService.user$().subscribe(user => {
      if (user) {
        this.userName = user.email.split('@')[0]; // Use email prefix as name
      }
    });

    // If not available, fetch from backend
    if (!this.userName) {
      this.authService.getCurrentUser().subscribe({
        next: (user) => {
          this.userName = user.email.split('@')[0];
        },
        error: (err) => {
          console.error('Error loading user:', err);
          this.userName = 'User';
        }
      });
    }
  }

  loadUpcomingEvents(): void {
    this.loading = true;
    this.eventService.getAllEvents().subscribe({
      next: (data) => {
        // Sort all events: valid first, expired last
        const sortedEvents = this.sortEventsByValidity(data);
        // Limit to 6 for dashboard preview
        this.upcomingEvents = sortedEvents.slice(0, 6);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading events:', err);
        this.loading = false;
      }
    });
  }

  /**
   * Sort events: valid events first, expired events last
   */
  sortEventsByValidity(events: Event[]): Event[] {
    return events.sort((a, b) => {
      const isAExpired = this.isEventExpired(a);
      const isBExpired = this.isEventExpired(b);
      
      // If one is expired and the other isn't, put the valid one first
      if (isAExpired && !isBExpired) return 1;
      if (!isAExpired && isBExpired) return -1;
      
      // If both have the same status, sort by date (ascending)
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }

  /**
   * Check if event has expired
   */
  isEventExpired(event: Event): boolean {
    const eventDate = new Date(event.date);
    const now = new Date();
    eventDate.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    return eventDate < now;
  }

  addToWishlist(eventId: number): void {
    this.wishlistService.add(eventId).subscribe({
      next: () => {
        this.modal.show({
          title: 'Adăugat cu succes!',
          message: 'Evenimentul a fost adăugat în wishlistul tău!',
          type: 'success'
        });
      },
      error: (err) => {
        this.modal.show({
          title: 'Eroare',
          message: err.error?.message || 'A apărut o problemă.',
          type: 'error'
        });
      }
    });
  }
}
