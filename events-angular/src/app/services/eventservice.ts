import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface TicketType {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

export interface Seat {
  id: number;
  label: string;
  x: number;
  y: number;
  reserved: boolean;
}

export interface Event {
  id: number;
  title: string;
  artist: string;
  category: string;
  location: string;
  date: string;
  startTime: string;
  organizer: string;
  guests: string;
  description: string;
  imageUrl: string;
  hasSeatMap: boolean;
  loyaltyPoints: number;
  ticketTypes: TicketType[];
  seats: Seat[];
}

// Backend response interfaces
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface EventsListResponse {
  success: boolean;
  data: Event[];
  total: number;
  limit: number;
  offset: number;
}

@Injectable({
  providedIn: 'root',
})
export class EventService {
  private readonly API = 'http://localhost:3000/api/events';

  constructor(private http: HttpClient) {}

  getAllEvents(): Observable<Event[]> {
    return this.http.get<EventsListResponse>(this.API).pipe(
      map(response => response.data)
    );
  }

  getEventById(id: number): Observable<Event> {
    return this.http.get<ApiResponse<Event>>(`${this.API}/${id}`).pipe(
      map(response => response.data)
    );
  }

  deleteEvent(id: number): Observable<any> {
    return this.http.delete<ApiResponse<any>>(`${this.API}/${id}`);
  }


  filterEvents(params: {
    category?: string;
    location?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Observable<Event[]> {
    let httpParams = new HttpParams();
    if (params.category) httpParams = httpParams.set('category', params.category);
    if (params.location) httpParams = httpParams.set('location', params.location);
    if (params.dateFrom) httpParams = httpParams.set('dateFrom', params.dateFrom);
    if (params.dateTo) httpParams = httpParams.set('dateTo', params.dateTo);

    return this.http.get<EventsListResponse>(`${this.API}/filter`, { params: httpParams }).pipe(
      map(response => response.data)
    );
  }

  addEvent(event: Event): Observable<Event> {
    return this.http.post<ApiResponse<Event>>(this.API, event).pipe(
      map(response => response.data)
    );
  }

  updateEvent(id: number, event: Event): Observable<Event> {
    return this.http.put<ApiResponse<Event>>(`${this.API}/${id}`, event).pipe(
      map(response => response.data)
    );
  }

}
