import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from "rxjs";
import { map } from 'rxjs/operators';

interface WishlistResponse {
  success: boolean;
  message?: string;
  data?: any;
}

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private baseUrl = 'http://localhost:3000/api/wishlist';

  constructor(private http: HttpClient) {}
  add(eventId: number): Observable<any> {
    return this.http.post<WishlistResponse>(this.baseUrl, { eventId }).pipe(
      map(response => response.data)
    );
  }
  getWishlist(): Observable<any[]> {
    return this.http.get<WishlistResponse>(this.baseUrl).pipe(
      map(response => response.data || [])
    );
  }
  removeFromWishlist(eventId: number): Observable<any> {
    return this.http.delete<WishlistResponse>(`${this.baseUrl}/${eventId}`).pipe(
      map(response => response)
    );
  }
  checkIfInWishlist(eventId: number): Observable<boolean> {
    return this.http.get<WishlistResponse>(`${this.baseUrl}/check/${eventId}`).pipe(
      map(response => response.data?.inWishlist || false)
    );
  }
  getWishlistCount(): Observable<number> {
    return this.http.get<WishlistResponse>(`${this.baseUrl}/count`).pipe(
      map(response => response.data?.count || 0)
    );
  }
  clearWishlist(): Observable<any> {
    return this.http.delete<WishlistResponse>(this.baseUrl).pipe(
      map(response => response)
    );
  }
}
