import { Component, OnInit } from '@angular/core';
import { DiscountService, AvailableDiscount } from '../../services/discount.service';
import { LoyaltyPointsService } from '../../services/loyaltypoints.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-loyalty-points',
  templateUrl: './loyalty-points.component.html',
  styleUrls: ['./loyalty-points.component.css']
})
export class LoyaltyPointsComponent implements OnInit {
  totalPoints: number = 0;
  discounts: AvailableDiscount[] = [];
  loading: boolean = true;
  error: string = '';

  constructor(
    private discountService: DiscountService,
    private loyaltyPointsService: LoyaltyPointsService
  ) {}

  ngOnInit(): void {
    forkJoin({
      totalPoints: this.loyaltyPointsService.getTotalPoints(),
      discounts: this.discountService.getAllDiscounts()
    }).subscribe({
      next: ({ totalPoints, discounts }) => {
        this.totalPoints = totalPoints;
        this.discounts = discounts;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading loyalty data:', err);
        this.error = 'Nu s-au putut încărca datele. Verifică dacă backend-ul rulează.';
        this.loading = false;
      }
    });
  }
}
