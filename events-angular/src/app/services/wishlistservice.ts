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

  /**
   * Add event to wishlist
   * Uses JWT token from interceptor - no need to send userId
   */
  add(eventId: number): Observable<any> {
    return this.http.post<WishlistResponse>(this.baseUrl, { eventId }).pipe(
      map(response => response.data)
    );
  }

  /**
   * Get current user's wishlist
   * Uses JWT token from interceptor - userId is extracted from token
   */
  getWishlist(): Observable<any[]> {
    return this.http.get<WishlistResponse>(this.baseUrl).pipe(
      map(response => response.data || [])
    );
  }

  /**
   * Remove event from wishlist
   */
  removeFromWishlist(eventId: number): Observable<any> {
    return this.http.delete<WishlistResponse>(`${this.baseUrl}/${eventId}`).pipe(
      map(response => response)
    );
  }

  /**
   * Check if event is in wishlist
   */
  checkIfInWishlist(eventId: number): Observable<boolean> {
    return this.http.get<WishlistResponse>(`${this.baseUrl}/check/${eventId}`).pipe(
      map(response => response.data?.inWishlist || false)
    );
  }

  /**
   * Get wishlist count
   */
  getWishlistCount(): Observable<number> {
    return this.http.get<WishlistResponse>(`${this.baseUrl}/count`).pipe(
      map(response => response.data?.count || 0)
    );
  }

  /**
   * Clear entire wishlist
   */
  clearWishlist(): Observable<any> {
    return this.http.delete<WishlistResponse>(this.baseUrl).pipe(
      map(response => response)
    );
  }
}
