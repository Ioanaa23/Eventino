import { Component, OnInit } from '@angular/core';
import { EventService, Event } from '../../services/eventservice';
import {WishlistService} from "../../services/wishlistservice";
import {ModalService} from "../../services/modalservice";

@Component({
  selector: 'app-events-list',
  templateUrl: './events-list.component.html',
  styleUrls: ['./events-list.component.css']
})
export class EventsListComponent implements OnInit {
  events: Event[] = [];
  filtered: Event[] = [];
  wishlistEventIds: Set<number> = new Set(); // Track which events are in wishlist

  categories = ['concert', 'teatru', 'expoziție', 'stand-up', 'festival', 'balet'];
  selectedCategory = '';
  selectedLocation = '';
  startDate = '';
  endDate = '';

  constructor(private eventService: EventService, private wishlistService: WishlistService,   private modal: ModalService
  ) {}

  ngOnInit(): void {
    this.loadEvents();
    this.loadWishlist();
  }

  loadEvents(): void {
    this.eventService.getAllEvents().subscribe(data => {
      this.events = data;
      this.filtered = this.sortEventsByValidity([...this.events]);
    });
  }

  /**
   * Load wishlist to track which events are saved
   */
  loadWishlist(): void {
    this.wishlistService.getWishlist().subscribe({
      next: (wishlist) => {
        this.wishlistEventIds.clear();
        wishlist.forEach((item: any) => {
          this.wishlistEventIds.add(item.eventId);
        });
      },
      error: (err) => {
        // User might not be logged in, that's okay
        console.log('Could not load wishlist:', err);
      }
    });
  }

  /**
   * Check if event is in wishlist
   */
  isInWishlist(eventId: number): boolean {
    return this.wishlistEventIds.has(eventId);
  }

  /**
   * Sort events: upcoming events first (by date ascending), expired events last (by date descending)
   */
  sortEventsByValidity(events: Event[]): Event[] {
    const now = new Date();
    
    // Separate events into three categories
    const upcomingEvents: Event[] = [];
    const expiredEvents: Event[] = [];
    
    events.forEach(event => {
      if (this.isEventExpired(event)) {
        expiredEvents.push(event);
      } else {
        upcomingEvents.push(event);
      }
    });
    
    // Sort upcoming events: soonest first (ascending by date and time)
    upcomingEvents.sort((a, b) => {
      const dateA = this.getEventDateTime(a);
      const dateB = this.getEventDateTime(b);
      return dateA.getTime() - dateB.getTime();
    });
    
    // Sort expired events: most recent first (descending by date and time)
    expiredEvents.sort((a, b) => {
      const dateA = this.getEventDateTime(a);
      const dateB = this.getEventDateTime(b);
      return dateB.getTime() - dateA.getTime();
    });
    
    // Combine: upcoming events first, then expired events
    return [...upcomingEvents, ...expiredEvents];
  }

  /**
   * Get event date and time as a single Date object
   */
  private getEventDateTime(event: Event): Date {
    const eventDate = new Date(event.date);
    
    // If event has a startTime, parse it and add to the date
    if (event.startTime) {
      const timeParts = event.startTime.split(':');
      if (timeParts.length >= 2) {
        eventDate.setHours(parseInt(timeParts[0], 10));
        eventDate.setMinutes(parseInt(timeParts[1], 10));
        eventDate.setSeconds(0);
        eventDate.setMilliseconds(0);
      }
    } else {
      // If no time specified, set to end of day (23:59) so it appears later
      eventDate.setHours(23, 59, 59, 999);
    }
    
    return eventDate;
  }

  /**
   * Check if event has expired (considering both date and time)
   */
  isEventExpired(event: Event): boolean {
    const eventDateTime = this.getEventDateTime(event);
    const now = new Date();
    return eventDateTime < now;
  }

  applyFilters(): void {
    // If no filters are selected, show all events sorted
    if (!this.selectedCategory && !this.selectedLocation && !this.startDate && !this.endDate) {
      this.filtered = this.sortEventsByValidity([...this.events]);
      return;
    }

    // Validate date range
    if (this.startDate && this.endDate && this.startDate > this.endDate) {
      alert('⚠️ Data de start trebuie să fie înainte de data de final!');
      return;
    }

    const params: any = {};
    
    // Category filter
    if (this.selectedCategory) {
      params.category = this.selectedCategory;
    }
    
    // Location filter
    if (this.selectedLocation) {
      params.location = this.selectedLocation;
    }
    
    // Date filters - backend expects dateFrom and dateTo
    if (this.startDate) {
      params.dateFrom = this.startDate;
    }
    if (this.endDate) {
      params.dateTo = this.endDate;
    }

    console.log('🔍 Applying filters:', params);

    this.eventService.filterEvents(params).subscribe({
      next: (data) => {
        console.log('✅ Received filtered events:', data.length, 'events');
        this.filtered = this.sortEventsByValidity(data);
      },
      error: (err) => {
        console.error('❌ Error filtering events:', err);
        this.filtered = this.sortEventsByValidity([...this.events]);
      }
    });
  }

  resetFilters(): void {
    this.selectedCategory = '';
    this.selectedLocation = '';
    this.startDate = '';
    this.endDate = '';
    this.filtered = this.sortEventsByValidity([...this.events]);
  }

  addToWishlist(eventId: number) {
    // Check if already in wishlist
    if (this.isInWishlist(eventId)) {
      // Remove from wishlist
      this.wishlistService.removeFromWishlist(eventId).subscribe({
        next: () => {
          this.wishlistEventIds.delete(eventId);
          this.modal.show({
            title: 'Șters din wishlist',
            message: 'Evenimentul a fost șters din wishlistul tău!',
            type: 'success'
          });
        },
        error: err => {
          this.modal.show({
            title: 'Eroare',
            message: err.error?.message || 'A apărut o problemă.',
            type: 'error'
          });
        }
      });
    } else {
      // Add to wishlist
      this.wishlistService.add(eventId).subscribe({
        next: () => {
          this.wishlistEventIds.add(eventId);
          this.modal.show({
            title: 'Adăugat cu succes!',
            message: 'Evenimentul a fost adăugat în wishlistul tău!',
            type: 'success'
          });
        },
        error: err => {
          this.modal.show({
            title: 'Eroare',
            message: err.error?.message || 'A apărut o problemă.',
            type: 'error'
          });
        }
      });
    }
  }
}
