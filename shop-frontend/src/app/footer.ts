import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from './auth.service';
import { Catalog } from './catalog.service';
import { Icon } from './icon';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon],
  template: `
    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-brand">
          <span class="brand-word">NAMMA<span>ANGADI</span></span>
          <p>Contemporary fashion, handpicked labels and festive favourites — thoughtfully curated in Bengaluru and delivered across India.</p>
          <div class="footer-badges">
            <span><app-icon name="shield" [size]="15" /> Secure payments</span>
            <span><app-icon name="truck" [size]="15" /> PAN-India delivery</span>
          </div>
        </div>

        <div class="footer-col">
          <h3>Shop</h3>
          <a routerLink="/shop">All fashion</a>
          @for (cat of catalog.categories(); track cat.id) {
            <a routerLink="/shop" [queryParams]="{ category: cat.slug }">{{ cat.name }}</a>
          }
          <a routerLink="/shop" [queryParams]="{ sort: 'newest' }">New arrivals</a>
        </div>

        <div class="footer-col">
          <h3>My account</h3>
          @if (auth.loggedIn()) {
            <a routerLink="/account">Account &amp; addresses</a>
            <a routerLink="/orders">My orders</a>
            <a routerLink="/wishlist">Wishlist</a>
            <a routerLink="/cart">Shopping bag</a>
          } @else {
            <a routerLink="/login">Sign in</a>
            <a routerLink="/login" [queryParams]="{ mode: 'register' }">Create account</a>
            <a routerLink="/wishlist">Wishlist</a>
            <a routerLink="/cart">Shopping bag</a>
          }
        </div>

        <div class="footer-col">
          <h3>Help &amp; info</h3>
          <a routerLink="/" fragment="services">Delivery &amp; shipping</a>
          <a routerLink="/" fragment="services">Secure payments</a>
          <a routerLink="/" fragment="story">Our story</a>
          <a routerLink="/" fragment="categories">Shop by category</a>
        </div>
      </div>

      <div class="container footer-bottom">
        <span>© 2026 NAMMAANGADI. All rights reserved.</span>
        <span>Handpicked in Bengaluru · Delivered across India</span>
        <span>Secure payments via Razorpay</span>
      </div>
    </footer>
  `
})
export class Footer {
  auth = inject(AuthService);
  catalog = inject(Catalog);
}
