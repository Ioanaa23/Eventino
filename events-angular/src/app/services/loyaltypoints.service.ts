import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface LoyaltyPointsSummary {
  totalPoints: number;
  tier: string;
  tierBenefits: string[];
  pointsToNextTier: number | null;
  nextTier: string | null;
}

export interface PointsHistory {
  id: number;
  eventTitle: string;
  points: number;
  date: string;
  isPaid: boolean;
}

interface LoyaltyResponse {
  success: boolean;
  message?: string;
  data?: any;
}

@Injectable({
  providedIn: 'root'
})
export class LoyaltyPointsService {
  private baseUrl = 'http://localhost:3000/api/loyalty-points';

  constructor(private http: HttpClient) {}
  getTotalPoints(): Observable<number> {
    return this.http.get<LoyaltyResponse>(`${this.baseUrl}/total`).pipe(
      map(response => response.data?.totalPoints || 0)
    );
  }
  getPointsHistory(): Observable<PointsHistory[]> {
    return this.http.get<LoyaltyResponse>(`${this.baseUrl}/history`).pipe(
      map(response => response.data || [])
    );
  }
  getPointsSummary(): Observable<LoyaltyPointsSummary> {
    return this.http.get<LoyaltyResponse>(`${this.baseUrl}/summary`).pipe(
      map(response => response.data)
    );
  }
  getUserTier(): Observable<any> {
    return this.http.get<LoyaltyResponse>(`${this.baseUrl}/tier`).pipe(
      map(response => response.data)
    );
  }
}
