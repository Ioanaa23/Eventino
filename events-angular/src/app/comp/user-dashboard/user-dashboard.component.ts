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
    
    this.authService.user$().subscribe(user => {
      if (user) {
        this.userName = user.email.split('@')[0]; 
      }
    });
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
        
        const sortedEvents = this.sortEventsByValidity(data);
        
        this.upcomingEvents = sortedEvents.slice(0, 6);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading events:', err);
        this.loading = false;
      }
    });
  }
  sortEventsByValidity(events: Event[]): Event[] {
    return events.sort((a, b) => {
      const isAExpired = this.isEventExpired(a);
      const isBExpired = this.isEventExpired(b);
      if (isAExpired && !isBExpired) return 1;
      if (!isAExpired && isBExpired) return -1;
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }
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
