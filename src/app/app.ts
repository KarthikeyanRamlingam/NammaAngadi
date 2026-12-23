import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `
    <nav>
      <a routerLink="/">Products</a>
      @if (auth.loggedIn()) {
        <a routerLink="/cart">Cart</a>
        <a routerLink="/orders">Orders</a>
        <button (click)="auth.logout()">Logout</button>
      } @else {
        <a routerLink="/login">Login</a>
      }
    </nav>
    <router-outlet />
  `
})
export class App {
  auth = inject(AuthService);
}