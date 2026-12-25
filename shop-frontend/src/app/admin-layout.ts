import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';
import { CartStore } from './cart.store';
import { WishlistStore } from './wishlist.store';
import { Icon } from './icon';
import { initialsOf } from './format';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  template: `
    <div class="admin-shell">
      <aside class="admin-side">
        <a class="admin-brand" routerLink="/admin" aria-label="Studio console home">
          <span class="brand-mark">N</span>
          <span>
            <strong>NAMMAANGADI</strong>
            <small>Studio Console</small>
          </span>
        </a>

        <nav class="admin-nav" aria-label="Admin navigation">
          <span class="admin-nav-label">Manage</span>
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
            <app-icon name="grid" [size]="18" /> Dashboard
          </a>
          <a routerLink="/admin/orders" routerLinkActive="active">
            <app-icon name="orders" [size]="18" /> Orders
          </a>
          <span class="admin-nav-label">Storefront</span>
          <a routerLink="/">
            <app-icon name="box" [size]="18" /> View store
          </a>
        </nav>

        <div class="admin-side-foot">
          <div class="admin-user">
            <span class="avatar">{{ initials() }}</span>
            <span class="admin-user-mail">{{ auth.email() || 'Administrator' }}</span>
          </div>
          <button type="button" class="btn btn-outline btn-sm btn-block" (click)="signOut()">
            <app-icon name="logout" [size]="16" /> Sign out
          </button>
        </div>
      </aside>

      <div class="admin-main">
        <header class="admin-topbar">
          <span class="admin-topbar-title">Store administration</span>
          <div class="admin-topbar-right">
            <span class="admin-chip"><app-icon name="shield" [size]="14" /> Secure session</span>
            <span class="admin-topbar-user">{{ auth.email() }}</span>
          </div>
        </header>
        <main id="main" class="admin-content" tabindex="-1">
          <router-outlet />
        </main>
      </div>
    </div>
  `
})
export class AdminLayout {
  auth = inject(AuthService);
  private cart = inject(CartStore);
  private wishlist = inject(WishlistStore);
  private router = inject(Router);

  initials = () => initialsOf(this.auth.email());

  signOut() {
    this.auth.logout();
    this.cart.clearPromo();
    this.cart.refresh();
    this.wishlist.refresh();
    this.router.navigate(['/login']);
  }
}
