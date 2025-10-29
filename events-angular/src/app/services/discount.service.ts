import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface DiscountCode {
  code: string;
  discount: number;
  requiredPoints: number;
  description: string;
}

export interface AvailableDiscount extends DiscountCode {
  isAvailable: boolean;
  pointsNeeded?: number;
}

interface DiscountResponse {
  success: boolean;
  message?: string;
  data?: any;
}

@Injectable({
  providedIn: 'root'
})
export class DiscountService {
  private baseUrl = 'http://localhost:3000/api/discounts';

  constructor(private http: HttpClient) {}

  /**
   * Get all discount codes with availability status
   */
  getAllDiscounts(): Observable<AvailableDiscount[]> {
    return this.http.get<DiscountResponse>(this.baseUrl).pipe(
      map(response => response.data || [])
    );
  }

  /**
   * Get only unlocked (available) discount codes
   */
  getUnlockedDiscounts(): Observable<DiscountCode[]> {
    return this.http.get<DiscountResponse>(`${this.baseUrl}/available`).pipe(
      map(response => response.data || [])
    );
  }

  /**
   * Validate a discount code
   */
  validateDiscount(code: string): Observable<{ valid: boolean; discount?: number; message?: string }> {
    return this.http.post<DiscountResponse>(`${this.baseUrl}/validate`, { code }).pipe(
      map(response => ({
        valid: response.success,
        discount: response.data?.discount,
        message: response.message
      }))
    );
  }

  /**
   * Get best available discount
   */
  getBestDiscount(): Observable<DiscountCode | null> {
    return this.http.get<DiscountResponse>(`${this.baseUrl}/best`).pipe(
      map(response => response.data)
    );
  }
}

