import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-payment-success',
  template: `
    <div class="flex items-center justify-center min-h-screen bg-gray-100">
      <div class="text-center p-8 bg-white rounded-lg shadow-lg" *ngIf="loading">
        <div class="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <h2 class="text-2xl font-semibold text-gray-800 mb-2">Processing your payment...</h2>
        <p class="text-gray-600">Please wait while we confirm your purchase.</p>
      </div>

      <div class="text-center p-8 bg-white rounded-lg shadow-lg" *ngIf="!loading && success">
        <div class="text-green-500 mb-4">
          <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
          </svg>
        </div>
        <h2 class="text-2xl font-semibold text-gray-800 mb-2">Payment Successful!</h2>
        <p class="text-gray-600 mb-4">Your ticket has been confirmed.</p>
        <p class="text-sm text-gray-500">Redirecting to your tickets...</p>
      </div>

      <div class="text-center p-8 bg-white rounded-lg shadow-lg" *ngIf="!loading && !success">
        <div class="text-red-500 mb-4">
          <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </div>
        <h2 class="text-2xl font-semibold text-gray-800 mb-2">Payment Failed</h2>
        <p class="text-gray-600 mb-4">{{ errorMessage }}</p>
        <button 
          (click)="goToReservations()" 
          class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Back to Reservations
        </button>
      </div>
    </div>
  `,
  styles: []
})
export class PaymentSuccessComponent implements OnInit {
  loading = true;
  success = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // Get session_id from URL
    const sessionId = this.route.snapshot.queryParamMap.get('session_id');
    
    if (!sessionId) {
      this.loading = false;
      this.success = false;
      this.errorMessage = 'No payment session found.';
      setTimeout(() => this.goToReservations(), 3000);
      return;
    }

    // Verify payment with backend
    console.log('=== PAYMENT VERIFICATION ===');
    console.log('Session ID:', sessionId);
    console.log('Calling:', `http://localhost:3000/api/stripe/session/${sessionId}`);
    
    // Get JWT token from localStorage
    const token = localStorage.getItem('jwt');
    console.log('JWT token present:', !!token);
    
    if (!token) {
      console.error('❌ No JWT token found! User might not be authenticated.');
      this.loading = false;
      this.success = false;
      this.errorMessage = 'Authentication required. Please login again.';
      setTimeout(() => this.router.navigate(['/login']), 2000);
      return;
    }
    
    // Add Authorization header
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    this.http.get<any>(`http://localhost:3000/api/stripe/session/${sessionId}`, { headers }).subscribe({
      next: (response) => {
        console.log('Backend response:', response);
        console.log('Payment status:', response.data?.payment_status);
        
        if (response.success && response.data.payment_status === 'paid') {
          console.log('✅ Payment verified successfully!');
          this.loading = false;
          this.success = true;
          
          // Redirect to paid reservations after 2 seconds
          setTimeout(() => {
            this.router.navigate(['/paid-reservations']);
          }, 2000);
        } else {
          console.warn('⚠️ Payment not completed:', response);
          this.loading = false;
          this.success = false;
          this.errorMessage = 'Payment was not completed.';
          setTimeout(() => this.goToReservations(), 3000);
        }
      },
      error: (err) => {
        console.error('❌ Error verifying payment:', err);
        console.error('Error details:', {
          status: err.status,
          statusText: err.statusText,
          error: err.error,
          message: err.message
        });
        this.loading = false;
        this.success = false;
        this.errorMessage = 'Failed to verify payment. Please check your paid tickets.';
        setTimeout(() => this.router.navigate(['/paid-reservations']), 3000);
      }
    });
  }

  goToReservations(): void {
    this.router.navigate(['/my-reservations']);
  }
}

