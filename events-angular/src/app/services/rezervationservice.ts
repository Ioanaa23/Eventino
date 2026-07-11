
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId?: number | null;
}

export interface Reservation {
  id: number;
  userId: number;
  eventId: number;
  seatId: number | null;
  ticketTypeId: number;
  loyaltyPointsGranted: number;
  createdAt: string;
  updatedAt: string;
  
  event?: {
    id: number;
    title: string;
    location: string;
    date: string;
    imageUrl: string;
    loyaltyPoints: number;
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
export interface ReservationResponse {
  success: boolean;
  message: string;
  data: Reservation;
}

export interface ReservationsListResponse {
  success: boolean;
  data: Reservation[];
  total: number;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly baseUrl = 'http://localhost:3000/api/reservations';

  constructor(private http: HttpClient) {}
  create(body: ReservationRequest): Observable<Reservation> {
    return this.http.post<ReservationResponse>(this.baseUrl, body).pipe(
      map(response => response.data)
    );
  }
  getMyReservations(): Observable<Reservation[]> {
    return this.http.get<ReservationsListResponse>(`${this.baseUrl}/my`).pipe(
      map(response => response.data)
    );
  }
  getReservationById(id: number): Observable<Reservation> {
    return this.http.get<ReservationResponse>(`${this.baseUrl}/${id}`).pipe(
      map(response => response.data)
    );
  }
  deleteReservation(id: number): Observable<void> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${id}`).pipe(
      map(() => void 0)
    );
  }
}
