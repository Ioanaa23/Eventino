import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface PaidReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId: number;
  stripeSessionId?: string;
  amount: number;
}

export interface PaidReservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number | null;
  amount: number | null;
  loyaltyPointsGranted: number;
  isPaid: boolean;
  createdAt: string;
  updatedAt: string;
  
  event?: {
    id: number;
    title: string;
    location: string;
    date: string;
    imageUrl: string;
  };
  seat?: {
    id: number;
    label: string;
  } | null;
  ticketType?: {
    id: number;
    name: string;
    price: number;
  };
}
export interface PaidReservationResponse {
  success: boolean;
  message: string;
  data: PaidReservation;
}

export interface PaidReservationsListResponse {
  success: boolean;
  data: PaidReservation[];
  total: number;
}

@Injectable({ providedIn: 'root' })
export class PaidReservationService {
  private baseUrl = 'http://localhost:3000/api/paid-reservations';

  constructor(private http: HttpClient) {}
  create(body: PaidReservationRequest): Observable<PaidReservation> {
    return this.http.post<PaidReservationResponse>(this.baseUrl, body).pipe(
      map(response => response.data)
    );
  }
  getMyPaidReservations(): Observable<PaidReservation[]> {
    return this.http.get<PaidReservationsListResponse>(`${this.baseUrl}/my`).pipe(
      map(response => response.data)
    );
  }
  getPaidReservationById(id: number): Observable<PaidReservation> {
    return this.http.get<PaidReservationResponse>(`${this.baseUrl}/${id}`).pipe(
      map(response => response.data)
    );
  }
  deletePaidReservation(id: number): Observable<void> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${id}`).pipe(
      map(() => void 0)
    );
  }
}
