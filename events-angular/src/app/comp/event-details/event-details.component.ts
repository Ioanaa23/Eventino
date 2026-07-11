import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService } from '../../services/eventservice';
import { SeatService } from '../../services/seatservice';
import {ReservationRequest, ReservationService} from "../../services/rezervationservice";
import {ModalService} from "../../services/modalservice";
import { AuthService } from '../../services/authservice';

@Component({
  selector: 'app-event-details',
  templateUrl: './event-details.component.html',
  styleUrls: ['./event-details.component.css'],
})
export class EventDetailsComponent implements OnInit {
  event: any;
  selectedSeats: Set<string> = new Set();
  selectedSeat: any = null;
  selectedTicket: any = null;
  isEventExpired: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private eventService: EventService,
    private seatService: SeatService,
    private reservationService: ReservationService,
    private modal: ModalService,
    private authService: AuthService,
    private router: Router

  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.eventService.getEventById(+id).subscribe((event) => {
        
        this.event = {
          ...event,
          
          ticketTypes: event.ticketTypes?.map((tt: any) => ({
            ...tt,
            quantity: tt.availableQuantity
          })) || []
        };
        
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
    if (this.event?.hasSeatMap) return;
    this.selectedTicket = ticket;
  }

  getTicketOptions(): Array<{ id?: number; name: string; price: number; available: number; total: number }> {
    if (!this.event?.hasSeatMap) {
      return (this.event?.ticketTypes || []).map((ticket: any) => ({
        id: ticket.id,
        name: ticket.name,
        price: ticket.price,
        available: ticket.quantity,
        total: ticket.quantity,
      }));
    }

    const sections = new Map<string, { name: string; price: number; available: number; total: number }>();

    (this.event.seats || []).forEach((seat: any) => {
      const name = seat.section || 'Standard';
      const current = sections.get(name);

      if (current) {
        current.total++;
        if (!seat.reserved) current.available++;
      } else {
        sections.set(name, {
          name,
          price: seat.price ?? 0,
          available: seat.reserved ? 0 : 1,
          total: 1,
        });
      }
    });

    return Array.from(sections.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  getVenueType(): 'arena-nationala' | 'sala-palatului' | 'default' {
    const location = this.normalizeText(this.event?.location || '');

    if (location.includes('arena nationala')) {
      return 'arena-nationala';
    }

    if (location.includes('sala palatului')) {
      return 'sala-palatului';
    }

    return 'default';
  }

  getSeatMapTitle(): string {
    const venueType = this.getVenueType();

    if (venueType === 'arena-nationala') {
      return 'Alege locul pe Arena Națională';
    }

    if (venueType === 'sala-palatului') {
      return 'Alege locul în Sala Palatului';
    }

    return 'Alege locul';
  }

  getSeatPosition(seat: any): { [key: string]: string } {
    return {
      left: `${seat.x}px`,
      top: `${seat.y}px`,
    };
  }

  getSeatSectionClass(seat: any): string {
    const section = this.normalizeText(seat.section || 'standard')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    return `section-${section || 'standard'}`;
  }

  reserve(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url }
      });
      return;
    }

    if (this.isEventExpired) {
      this.modal.show({
        title: 'Eveniment expirat',
        message: 'Nu poți rezerva bilete pentru evenimente care au trecut.',
        type: 'error'
      });
      return;
    }
    
    if (this.event.hasSeatMap && !this.selectedSeat) { alert('Alege un loc'); return; }
    if (!this.event.hasSeatMap && !this.selectedTicket) { alert('Alege tipul de bilet'); return; }

    const payload: ReservationRequest = {
      userId: +localStorage.getItem('uid')!,
      eventId: this.event.id,
      seatId: this.event.hasSeatMap ? this.selectedSeat?.id : null,
      ticketTypeId: this.event.hasSeatMap ? null : this.selectedTicket.id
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

        if (this.selectedTicket) {
          this.selectedTicket.quantity -= 1;
        }

        this.selectedSeat = null;
        this.selectedTicket = null;
      },
      error: err => alert('Fail: ' + (err.error?.message || 'server error'))
    });
  }
  private normalizeText(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }
}
