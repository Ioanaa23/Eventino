import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, tap, map } from 'rxjs';

// ===================================
// Backend Response Interfaces
// ===================================

export interface User {
  id: number;
  email: string;
  roles: string[]; // Array of roles: ["USER"] or ["ADMIN"] or ["USER", "ADMIN"]
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface UserIdResponse {
  success: boolean;
  data: {
    userId: number;
  };
}

export interface JwtPayload {
  userId: number;
  email: string;
  roles: string[];
  iat: number;
  exp: number;
}

// ===================================
// AuthService
// ===================================

@Injectable({ providedIn: 'root' })
export class AuthService {
  private jwt$ = new BehaviorSubject<string | null>(localStorage.getItem('jwt'));
  private currentUser$ = new BehaviorSubject<User | null>(null);
  private readonly baseUrl = 'http://localhost:3000/api/auth';

  constructor(private http: HttpClient) {
    // Load user from token on init
    const token = this.getToken();
    if (token) {
      const payload = this.decodeToken(token);
      if (payload && !this.isTokenExpired(token)) {
        // Token is valid, fetch full user profile
        this.loadCurrentUser();
      } else {
        // Token expired, clear it
        this.logout();
      }
    }
  }

  /**
   * Login user with email and password
   * Backend response: { success, message, data: { user, token } }
   */
  login(data: { email: string; password: string }) {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, data).pipe(
      tap(res => {
        if (res.success && res.data) {
          localStorage.setItem('jwt', res.data.token);
          this.jwt$.next(res.data.token);
          this.currentUser$.next(res.data.user);
        }
      })
    );
  }

  /**
   * Register new user
   * Backend requires: { email, password, confirmPassword }
   * Backend response: { success, message, data: { user, token } }
   */
  register(data: { email: string; password: string; confirmPassword: string }) {
    return this.http.post<AuthResponse>(`${this.baseUrl}/register`, data).pipe(
      tap(res => {
        if (res.success && res.data) {
          localStorage.setItem('jwt', res.data.token);
          this.jwt$.next(res.data.token);
          this.currentUser$.next(res.data.user);
        }
      })
    );
  }

  /**
   * Get user ID from backend using JWT token
   * Backend endpoint: GET /api/auth/user-id (requires Authorization header)
   */
  getUserId() {
    const headers = this.getAuthHeaders();
    return this.http.get<UserIdResponse>(`${this.baseUrl}/user-id`, { headers }).pipe(
      map(res => res.data.userId)
    );
  }

  /**
   * Get current user profile
   * Backend endpoint: GET /api/auth/me (requires Authorization header)
   */
  getCurrentUser() {
    const headers = this.getAuthHeaders();
    return this.http.get<{ success: boolean; data: User }>(`${this.baseUrl}/me`, { headers }).pipe(
      tap(res => {
        if (res.success && res.data) {
          this.currentUser$.next(res.data);
        }
      }),
      map(res => res.data)
    );
  }

  /**
   * Load current user profile (internal use)
   */
  private loadCurrentUser() {
    this.getCurrentUser().subscribe({
      next: () => {},
      error: () => this.logout()
    });
  }

  /**
   * Logout user (clear local storage and state)
   */
  logout() {
    localStorage.removeItem('jwt');
    this.jwt$.next(null);
    this.currentUser$.next(null);
  }

  /**
   * Get JWT token from storage
   */
  getToken(): string | null {
    return localStorage.getItem('jwt');
  }

  /**
   * Observable of JWT token
   */
  token$() {
    return this.jwt$.asObservable();
  }

  /**
   * Observable of current user
   */
  user$() {
    return this.currentUser$.asObservable();
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token && !this.isTokenExpired(token);
  }

  /**
   * Check if user has ADMIN role
   * Backend returns roles as array: ["USER"] or ["ADMIN"] or both
   */
  isAdmin(): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    const payload = this.decodeToken(token);
    if (!payload || !payload.roles) return false;
    
    return payload.roles.includes('ADMIN');
  }

  /**
   * Check if user has specific role
   */
  hasRole(role: string): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    const payload = this.decodeToken(token);
    if (!payload || !payload.roles) return false;
    
    return payload.roles.includes(role);
  }

  /**
   * Decode JWT token to get payload
   */
  private decodeToken(token: string): JwtPayload | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }

  /**
   * Check if token is expired
   */
  private isTokenExpired(token: string): boolean {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return true;
    
    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
  }

  /**
   * Get Authorization headers with JWT token
   */
  private getAuthHeaders(): HttpHeaders {
    const token = this.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }
}
