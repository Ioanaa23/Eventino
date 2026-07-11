import { Component, OnInit } from '@angular/core';
import { Event, EventService } from '../../services/eventservice';

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.css'
})
export class LandingPageComponent implements OnInit {
  availableEvents: Event[] = [];
  loading = true;
  error = '';

  constructor(private eventService: EventService) {}

  ngOnInit(): void {
    this.eventService.getAllEvents().subscribe({
      next: (events) => {
        this.availableEvents = events
          .filter((event) => !this.isEventExpired(event))
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(0, 6);
        this.loading = false;
      },
      error: () => {
        this.error = 'Evenimentele nu au putut fi încărcate momentan.';
        this.loading = false;
      }
    });
  }

  isEventExpired(event: Event): boolean {
    const eventDate = new Date(event.date);
    const now = new Date();
    eventDate.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    return eventDate < now;
  }
}
