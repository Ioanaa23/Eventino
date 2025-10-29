
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ReservationRequest {
  userId: number;
  eventId: number;
  seatId?: number | null;
  ticketTypeId: number;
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
  // Nested objects for frontend compatibility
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

// Backend response interfaces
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

  /**
   * Create a new reservation
   */
  create(body: ReservationRequest): Observable<Reservation> {
    return this.http.post<ReservationResponse>(this.baseUrl, body).pipe(
      map(response => response.data)
    );
  }

  /**
   * Get current user's reservations
   */
  getMyReservations(): Observable<Reservation[]> {
    return this.http.get<ReservationsListResponse>(`${this.baseUrl}/my`).pipe(
      map(response => response.data)
    );
  }

  /**
   * Get reservation by ID
   */
  getReservationById(id: number): Observable<Reservation> {
    return this.http.get<ReservationResponse>(`${this.baseUrl}/${id}`).pipe(
      map(response => response.data)
    );
  }

  /**
   * Delete a reservation
   */
  deleteReservation(id: number): Observable<void> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${id}`).pipe(
      map(() => void 0)
    );
  }
}
