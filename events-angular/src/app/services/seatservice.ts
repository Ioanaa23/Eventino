import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Seat {
  id: number;
  label: string;
  x: number;
  y: number;
  isReserved: boolean;
  price: number | null;
  section: string | null;
}

export interface SeatsResponse {
  success: boolean;
  data: Seat[];
  total: number;
}

export interface SeatResponse {
  success: boolean;
  data: Seat;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class SeatService {
  private apiUrl = 'http://localhost:3000/api/events';

  constructor(private http: HttpClient) {}

  getSeatsByEventId(eventId: number): Observable<Seat[]> {
    return this.http.get<SeatsResponse>(`${this.apiUrl}/${eventId}/seats`).pipe(
      map(response => response.data.map(seat => ({
        ...seat,
        reserved: seat.isReserved // Map isReserved to reserved for compatibility
      })))
    );
  }

  reserveSeat(eventId: number, seatId: number): Observable<Seat> {
    return this.http.put<SeatResponse>(`${this.apiUrl}/${eventId}/seats/${seatId}`, {
      isReserved: true
    }).pipe(
      map(response => ({
        ...response.data,
        reserved: response.data.isReserved
      }))
    );
  }

  addSeatsToEvent(eventId: number, seats: any[]): Observable<Seat[]> {
    return this.http.post<{success: boolean; data: Seat[]; created: number}>(
      `${this.apiUrl}/${eventId}/seats/bulk`,
      { seats }
    ).pipe(
      map(response => response.data.map(seat => ({
        ...seat,
        reserved: seat.isReserved
      })))
    );
  }
}
