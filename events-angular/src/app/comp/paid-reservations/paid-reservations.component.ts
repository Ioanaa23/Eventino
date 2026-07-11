import { Component, OnInit } from '@angular/core';
import { PaidReservationService, PaidReservation } from '../../services/paidreservationservice';

@Component({
  selector: 'app-paid-reservations',
  templateUrl: './paid-reservations.component.html',
  styleUrls: ['./paid-reservations.component.css']
})
export class PaidReservationsComponent implements OnInit {
  paidReservations: PaidReservation[] = [];
  userId: number = Number(localStorage.getItem('uid'));

  constructor(
    private paidService: PaidReservationService
  ) {}

  ngOnInit(): void {
    
    this.paidService.getMyPaidReservations().subscribe({
      next: (reservations: PaidReservation[]) => {
        this.paidReservations = reservations;
      },
      error: (err: any) => console.error('Eroare la getMyPaidReservations:', err)
    });
  }

  getTicketDescription(reservation: PaidReservation): string {
    const ticketType = reservation.ticketType?.name || 'Bilet';
    const seatLabel = reservation.seat?.label;

    return seatLabel ? `${ticketType} - Loc ${seatLabel}` : ticketType;
  }
}
