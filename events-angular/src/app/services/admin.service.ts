import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// ===================================
// Backend Response Interfaces
// ===================================

export interface UserStats {
  totalUsers: number;
  newUsersThisMonth: number;
  activeUsers: number;
  adminCount: number;
  regularUsers: number;
}

export interface EventStats {
  totalEvents: number;
  upcomingEvents: number;
  pastEvents: number;
  eventsByCategory: { category: string; count: number }[];
  popularEvents: {
    id: number;
    title: string;
    artist: string;
    totalReservations: number;
    paidReservations: number;
  }[];
}

export interface ReservationStats {
  totalReservations: number;
  unpaidReservations: number;
  paidReservations: number;
  totalRevenue: number;
  averageReservationValue: number;
  monthlyRevenue: number;
  monthlyReservationCount: number;
  dailyRevenue: { date: string; revenue: number }[];
}

export interface DashboardStats {
  users: UserStats;
  events: EventStats;
  reservations: ReservationStats;
  generatedAt: string;
}

export interface AdminUser {
  id: number;
  email: string;
  roles: string[];
  createdAt: string;
  reservationCount: number;
  wishlistCount: number;
}

export interface UsersListResponse {
  users: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface EventReport {
  event: {
    id: number;
    title: string;
    artist: string;
    date: string;
    location: string;
  };
  ticketTypes: {
    id: number;
    name: string;
    price: number;
    availableQuantity: number;
  }[];
  stats: {
    totalSeats: number;
    occupiedSeats: number;
    availableSeats: number;
    unpaidReservations: number;
    paidReservations: number;
    totalRevenue: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// ===================================
// AdminService
// ===================================

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly baseUrl = 'http://localhost:3000/api/admin';

  constructor(private http: HttpClient) {}

  // ===================================
  // Statistics Endpoints
  // ===================================

  /**
   * Get complete dashboard statistics
   */
  getDashboardStats(): Observable<ApiResponse<DashboardStats>> {
    return this.http.get<ApiResponse<DashboardStats>>(`${this.baseUrl}/stats/dashboard`);
  }

  /**
   * Get user statistics
   */
  getUserStats(): Observable<ApiResponse<UserStats>> {
    return this.http.get<ApiResponse<UserStats>>(`${this.baseUrl}/stats/users`);
  }

  /**
   * Get event statistics
   */
  getEventStats(): Observable<ApiResponse<EventStats>> {
    return this.http.get<ApiResponse<EventStats>>(`${this.baseUrl}/stats/events`);
  }

  /**
   * Get reservation statistics
   */
  getReservationStats(): Observable<ApiResponse<ReservationStats>> {
    return this.http.get<ApiResponse<ReservationStats>>(`${this.baseUrl}/stats/reservations`);
  }

  // ===================================
  // User Management Endpoints
  // ===================================

  /**
   * Get all users with pagination
   */
  getAllUsers(page = 1, limit = 50): Observable<ApiResponse<UsersListResponse>> {
    return this.http.get<ApiResponse<UsersListResponse>>(
      `${this.baseUrl}/users?page=${page}&limit=${limit}`
    );
  }

  /**
   * Create a new user
   */
  createUser(email: string, password: string, roles: string[]): Observable<ApiResponse<AdminUser>> {
    return this.http.post<ApiResponse<AdminUser>>(
      `${this.baseUrl}/users`,
      { email, password, roles }
    );
  }

  /**
   * Delete a user by ID
   */
  deleteUser(userId: number): Observable<ApiResponse<{ message: string; userId: number }>> {
    return this.http.delete<ApiResponse<{ message: string; userId: number }>>(
      `${this.baseUrl}/users/${userId}`
    );
  }

  /**
   * Update user role
   */
  updateUserRole(userId: number, roles: string[]): Observable<ApiResponse<AdminUser>> {
    return this.http.put<ApiResponse<AdminUser>>(
      `${this.baseUrl}/users/${userId}/role`,
      { roles }
    );
  }

  // ===================================
  // Analytics Endpoints
  // ===================================

  /**
   * Get detailed event report
   */
  getEventReport(eventId: number): Observable<ApiResponse<EventReport>> {
    return this.http.get<ApiResponse<EventReport>>(
      `${this.baseUrl}/events/${eventId}/report`
    );
  }
}




