import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, tap, map } from 'rxjs';
export interface User {
  id: number;
  email: string;
  roles: string[]; 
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
@Injectable({ providedIn: 'root' })
export class AuthService {
  private jwt$ = new BehaviorSubject<string | null>(localStorage.getItem('jwt'));
  private currentUser$ = new BehaviorSubject<User | null>(null);
  private readonly baseUrl = 'http://localhost:3000/api/auth';

  constructor(private http: HttpClient) {
    
    const token = this.getToken();
    if (token) {
      const payload = this.decodeToken(token);
      if (payload && !this.isTokenExpired(token)) {
        
        this.loadCurrentUser();
      } else {
        
        this.logout();
      }
    }
  }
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
  getUserId() {
    const headers = this.getAuthHeaders();
    return this.http.get<UserIdResponse>(`${this.baseUrl}/user-id`, { headers }).pipe(
      map(res => res.data.userId)
    );
  }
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
  private loadCurrentUser() {
    this.getCurrentUser().subscribe({
      next: () => {},
      error: () => this.logout()
    });
  }
  logout() {
    localStorage.removeItem('jwt');
    localStorage.removeItem('uid');
    this.jwt$.next(null);
    this.currentUser$.next(null);
  }
  getToken(): string | null {
    return localStorage.getItem('jwt');
  }
  token$() {
    return this.jwt$.asObservable();
  }
  user$() {
    return this.currentUser$.asObservable();
  }
  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token && !this.isTokenExpired(token);
  }
  isAdmin(): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    const payload = this.decodeToken(token);
    if (!payload || !payload.roles) return false;
    
    return payload.roles.includes('ADMIN');
  }
  hasRole(role: string): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    const payload = this.decodeToken(token);
    if (!payload || !payload.roles) return false;
    
    return payload.roles.includes(role);
  }
  private decodeToken(token: string): JwtPayload | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }
  private isTokenExpired(token: string): boolean {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return true;
    
    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
  }
  private getAuthHeaders(): HttpHeaders {
    const token = this.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }
}
