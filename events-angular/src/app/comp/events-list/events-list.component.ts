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
  wishlistEventIds: Set<number> = new Set(); 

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
  loadWishlist(): void {
    this.wishlistService.getWishlist().subscribe({
      next: (wishlist) => {
        this.wishlistEventIds.clear();
        wishlist.forEach((item: any) => {
          this.wishlistEventIds.add(item.eventId);
        });
      },
      error: (err) => {
        
        console.log('Could not load wishlist:', err);
      }
    });
  }
  isInWishlist(eventId: number): boolean {
    return this.wishlistEventIds.has(eventId);
  }
  sortEventsByValidity(events: Event[]): Event[] {
    const now = new Date();
    const upcomingEvents: Event[] = [];
    const expiredEvents: Event[] = [];
    
    events.forEach(event => {
      if (this.isEventExpired(event)) {
        expiredEvents.push(event);
      } else {
        upcomingEvents.push(event);
      }
    });
    upcomingEvents.sort((a, b) => {
      const dateA = this.getEventDateTime(a);
      const dateB = this.getEventDateTime(b);
      return dateA.getTime() - dateB.getTime();
    });
    expiredEvents.sort((a, b) => {
      const dateA = this.getEventDateTime(a);
      const dateB = this.getEventDateTime(b);
      return dateB.getTime() - dateA.getTime();
    });
    return [...upcomingEvents, ...expiredEvents];
  }
  private getEventDateTime(event: Event): Date {
    const eventDate = new Date(event.date);
    if (event.startTime) {
      const timeParts = event.startTime.split(':');
      if (timeParts.length >= 2) {
        eventDate.setHours(parseInt(timeParts[0], 10));
        eventDate.setMinutes(parseInt(timeParts[1], 10));
        eventDate.setSeconds(0);
        eventDate.setMilliseconds(0);
      }
    } else {
      
      eventDate.setHours(23, 59, 59, 999);
    }
    
    return eventDate;
  }
  isEventExpired(event: Event): boolean {
    const eventDateTime = this.getEventDateTime(event);
    const now = new Date();
    return eventDateTime < now;
  }

  applyFilters(): void {
    
    if (!this.selectedCategory && !this.selectedLocation && !this.startDate && !this.endDate) {
      this.filtered = this.sortEventsByValidity([...this.events]);
      return;
    }
    if (this.startDate && this.endDate && this.startDate > this.endDate) {
      alert('⚠️ Data de start trebuie să fie înainte de data de final!');
      return;
    }

    const params: any = {};
    if (this.selectedCategory) {
      params.category = this.selectedCategory;
    }
    if (this.selectedLocation) {
      params.location = this.selectedLocation;
    }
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
    
    if (this.isInWishlist(eventId)) {
      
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
