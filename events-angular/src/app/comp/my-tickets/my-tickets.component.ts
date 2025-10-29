import { Component, OnInit } from '@angular/core';
import {Reservation, ReservationRequest, ReservationService} from "../../services/rezervationservice";
import {StripeService} from "../../services/stripeservice";
import { DiscountService, DiscountCode } from "../../services/discount.service";
import { Input } from '@angular/core';


@Component({
  selector: 'app-my-tickets',
  templateUrl: './my-tickets.component.html',
  styleUrls: ['./my-tickets.component.css']
})
export class MyTicketsComponent implements OnInit {

  reservations: Reservation[] = [];
  loading = true;
  discountCodes: DiscountCode[] = [];
  selectedDiscountCodes: string[] = []; // Code per reservation
  discounts: number[] = []; // Discount percentage per reservation


  constructor(
    private rs: ReservationService, 
    private stripe: StripeService,
    private discountService: DiscountService
  ) {}

  ngOnInit(): void {
    const uid = Number(localStorage.getItem('uid'));
    if (!uid) { this.loading = false; return; }

    this.rs.getMyReservations().subscribe({
      next: res => { 
        this.reservations = res;
        this.selectedDiscountCodes = new Array(res.length).fill('');
        this.discounts = new Array(res.length).fill(0);
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });

    this.discountService.getUnlockedDiscounts().subscribe({
      next: codes => {
        this.discountCodes = codes;
      },
      error: err => console.error('Failed to load discount codes:', err)
    });
  }

  /**
   * Handle discount code selection
   */
  onDiscountCodeChange(index: number, code: string): void {
    this.selectedDiscountCodes[index] = code;
    
    if (code) {
      const selectedDiscount = this.discountCodes.find(d => d.code === code);
      this.discounts[index] = selectedDiscount ? selectedDiscount.discount : 0;
    } else {
      this.discounts[index] = 0;
    }
  }

  pay(reservation: Reservation, index: number): void {
    
    // Null checks
    if (!reservation.ticketType || !reservation.event) {
      console.error('Missing ticket type or event data');
      return;
    }

    // Prepare Stripe checkout session parameters
    const checkoutParams: any = {
      eventId: reservation.event.id,
      ticketTypeId: reservation.ticketType.id,
      successUrl: `${window.location.origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${window.location.origin}/my-reservations`
    };

    // Only include seatId if it exists
    if (reservation.seat?.id) {
      checkoutParams.seatId = reservation.seat.id;
    }

    // Include discount code if selected
    const discountCode = this.selectedDiscountCodes[index];
    
    if (discountCode && discountCode.trim() !== '') {
      checkoutParams.discountCode = discountCode;
    }

    this.stripe.createCheckoutSession(checkoutParams).subscribe({
      next: res => {
        window.location.href = res.url;
      },
      error: err => {
        console.error('Payment failed', err);
        const errorMessage = err.error?.message || 'Failed to create payment session. Please try again.';
        alert(errorMessage);
      }
    });
  }




}
