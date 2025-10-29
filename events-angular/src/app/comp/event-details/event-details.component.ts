import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { EventService } from '../../services/eventservice';
import { SeatService } from '../../services/seatservice';
import {ReservationRequest, ReservationService} from "../../services/rezervationservice";
import {ModalService} from "../../services/modalservice";

@Component({
  selector: 'app-event-details',
  templateUrl: './event-details.component.html',
  styleUrls: ['./event-details.component.scss'],
})
export class EventDetailsComponent implements OnInit {
  event: any;
  selectedSeats: Set<string> = new Set();
  selectedSeat: any = null;
  selectedTicket: any = null;
  safeVideoUrl: SafeResourceUrl | null = null;
  isEventExpired: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private eventService: EventService,
    private seatService: SeatService,
    private sanitizer: DomSanitizer,
    private reservationService: ReservationService,
    private modal: ModalService

  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.eventService.getEventById(+id).subscribe((event) => {
        // Map backend data to frontend format
        this.event = {
          ...event,
          // Map availableQuantity to quantity for compatibility
          ticketTypes: event.ticketTypes?.map((tt: any) => ({
            ...tt,
            quantity: tt.availableQuantity
          })) || []
        };
        
        this.safeVideoUrl = this.sanitizeYouTube(event?.imageUrl || '');

        // Check if event has expired
        const eventDate = new Date(this.event.date);
        const now = new Date();
        eventDate.setHours(0, 0, 0, 0);
        now.setHours(0, 0, 0, 0);
        this.isEventExpired = eventDate < now;

        if (event.hasSeatMap) {
          this.seatService.getSeatsByEventId(+id).subscribe((seats) => {
            this.event.seats = seats;
          });
        }
      });
    }
  }

  toggleSeat(seat: any): void {
    if (seat.reserved) return;

    if (this.selectedSeat && this.selectedSeat.label === seat.label) {
      this.selectedSeat = null;
    } else {
      this.selectedSeat = seat;
    }
  }

  selectTicket(ticket: any): void {
    this.selectedTicket = ticket;
  }

  reserve(): void {
    if (this.isEventExpired) {
      this.modal.show({
        title: 'Eveniment expirat',
        message: 'Nu poți rezerva bilete pentru evenimente care au trecut.',
        type: 'error'
      });
      return;
    }
    
    if (!this.selectedTicket) { alert('Alege tipul de bilet'); return; }

    const payload: ReservationRequest = {
      userId: +localStorage.getItem('uid')!,
      eventId: this.event.id,
      seatId: this.event.hasSeatMap ? this.selectedSeat?.id : null,
      ticketTypeId: this.selectedTicket.id
    };

    this.reservationService.create(payload).subscribe({
      next: () => {
        this.modal.show({
          title: 'Succes!',
          message: `Ai rezervat cu succes!`,
          type: 'success'
        });

        if (this.selectedSeat) {
          this.selectedSeat.reserved = true;
        }

        this.selectedTicket.quantity -= 1;

        this.selectedSeat = null;
        this.selectedTicket = null;
      },
      error: err => alert('Fail: ' + (err.error?.message || 'server error'))
    });
  }



  sanitizeYouTube(url: string): SafeResourceUrl {
    if (!url) return '';
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
