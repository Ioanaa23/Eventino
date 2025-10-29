import { Component, OnInit } from '@angular/core';
import { PaidReservationService, PaidReservation } from '../../services/paidreservationservice';
import { Event } from '../../services/eventservice';

@Component({
  selector: 'app-paid-reservations',
  templateUrl: './paid-reservations.component.html',
  styleUrls: ['./paid-reservations.component.css']
})
export class PaidReservationsComponent implements OnInit {
  events: Event[] = [];
  paidReservations: PaidReservation[] = [];
  userId: number = Number(localStorage.getItem('uid'));

  constructor(
    private paidService: PaidReservationService
  ) {}

  ngOnInit(): void {
    // Use new backend API endpoint
    this.paidService.getMyPaidReservations().subscribe({
      next: (reservations: PaidReservation[]) => {
        this.paidReservations = reservations;
        // Extract unique events from paid reservations
        this.events = reservations
          .filter((r): r is PaidReservation & { event: any } => !!r.event)
          .map(r => ({
            id: r.event.id,
            title: r.event.title,
            artist: '',
            category: '',
            location: r.event.location,
            date: r.event.date,
            startTime: '',
            organizer: '',
            guests: '',
            description: '',
            imageUrl: r.event.imageUrl,
            hasSeatMap: false,
            loyaltyPoints: r.loyaltyPointsGranted,
            ticketTypes: [],
            seats: []
          }));
      },
      error: (err: any) => console.error('Eroare la getMyPaidReservations:', err)
    });
  }
}

