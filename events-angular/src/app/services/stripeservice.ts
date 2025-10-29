import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface StripeCheckoutResponse {
  success: boolean;
  message: string;
  data: {
    sessionId: string;
    url: string;
  };
}

@Injectable({ providedIn: 'root' })
export class StripeService {
  private readonly API = 'http://localhost:3000/api/stripe';

  constructor(private http: HttpClient) {}

  createCheckoutSession(params: {
    eventId: number;
    ticketTypeId: number;
    seatId?: number;
    discountCode?: string;
    successUrl?: string;
    cancelUrl?: string;
  }): Observable<{ url: string }> {
    // Remove undefined properties to pass Joi validation
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== undefined)
    );

    return this.http.post<StripeCheckoutResponse>(
      `${this.API}/create-checkout-session`,
      cleanParams
    ).pipe(
      map(response => ({ url: response.data.url }))
    );
  }

  getStripeConfig(): Observable<{ publishableKey: string }> {
    return this.http.get<{ success: boolean; data: { publishableKey: string } }>(
      `${this.API}/config`
    ).pipe(
      map(response => response.data)
    );
  }
}
