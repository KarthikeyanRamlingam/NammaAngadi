import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from './auth.service';
import { Icon } from './icon';
import { ProductCardComponent } from './product-card';
import { Seo } from './seo';
import { EmptyState } from './ui';
import { WishlistStore } from './wishlist.store';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink, Icon, ProductCardComponent, EmptyState],
  template: `
    <div class="container page">
      <header class="page-head">
        <div>
          <span class="eyebrow">Saved for later</span>
          <h1>Wishlist</h1>
          <p class="muted">
            {{ wishlist.items().length ? wishlist.items().length + (wishlist.items().length === 1 ? ' style' : ' styles') + ' you love' : 'Keep the pieces you love in one place' }}
          </p>
        </div>
        <a class="link-arrow" routerLink="/shop"><app-icon name="arrow-left" [size]="15" /> Continue shopping</a>
      </header>

      @if (!auth.loggedIn() && wishlist.items().length) {
        <div class="info-banner">
          <app-icon name="heart" [size]="17" />
          <span>Your wishlist is saved on this device. <a routerLink="/login" [queryParams]="{ returnUrl: '/wishlist' }">Sign in</a> to keep it across all your devices.</span>
        </div>
      }

      @if (wishlist.items().length) {
        <div class="product-grid">
          @for (item of wishlist.items(); track item.id) {
            <app-product-card [p]="item" />
          }
        </div>
      } @else {
        <div class="card-panel empty-panel">
          <app-empty-state
            icon="heart"
            title="Your wishlist is empty"
            text="Tap the heart on any style to save it here for later."
            actionLabel="Discover the collection"
            [actionLink]="['/shop']" />
        </div>
      }
    </div>
  `
})
export class WishlistPage {
  wishlist = inject(WishlistStore);
  auth = inject(AuthService);

  constructor() {
    inject(Seo).set('Wishlist', 'Your saved styles at NAMMAANGADI.');
  }
}
