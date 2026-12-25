import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './navbar';
import { Footer } from './footer';
import { CartDrawer } from './cart-drawer';

@Component({
  selector: 'app-storefront-layout',
  imports: [RouterOutlet, Navbar, Footer, CartDrawer],
  template: `
    <app-navbar />
    <main id="main" class="site-main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
    <app-cart-drawer />
  `
})
export class StorefrontLayout {}
