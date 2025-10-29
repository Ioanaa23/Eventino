import { Component, OnInit } from '@angular/core';
import { Event } from '../../services/eventservice';
import { WishlistService } from "../../services/wishlistservice";


@Component({
  selector: 'app-wishlist',
  templateUrl: './wishlist.component.html',
  styleUrls: ['./wishlist.component.css']
})
export class WishlistComponent implements OnInit {
  events: any[] = [];
  loading: boolean = true;
  error: string = '';

  constructor(private wishlistService: WishlistService) {}

  ngOnInit(): void {
    this.loadWishlist();
  }

  loadWishlist(): void {
    this.loading = true;
    this.error = '';
    
    this.wishlistService.getWishlist().subscribe({
      next: (wishlistItems) => {
        // Backend returns array of wishlist items with event details
        this.events = wishlistItems.map((item: any) => item.event);
        console.log('Wishlist loaded:', this.events);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading wishlist:', err);
        this.error = 'Failed to load wishlist';
        this.loading = false;
      }
    });
  }

  removeFromWishlist(eventId: number): void {
    this.wishlistService.removeFromWishlist(eventId).subscribe({
      next: () => {
        console.log('Event removed from wishlist');
        this.loadWishlist(); // Reload wishlist
      },
      error: (err) => {
        console.error('Error removing from wishlist:', err);
      }
    });
  }
}
