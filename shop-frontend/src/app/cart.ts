import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

interface CartLine { id: number; productId: number; name: string; price: number; quantity: number; }

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe],
  template: `
    <h2>Your cart</h2>
    <p>{{ message() }}</p>
    @for (line of lines(); track line.id) {
      <div>
        {{ line.name }} - {{ line.price | currency:'INR' }}
        <button (click)="setQuantity(line, line.quantity - 1)" [disabled]="line.quantity === 1">-</button>
        {{ line.quantity }}
        <button (click)="setQuantity(line, line.quantity + 1)">+</button>
        <button (click)="remove(line)">Remove</button>
      </div>
    } @empty {
      <p>Your cart is empty.</p>
    }
    @if (lines().length) {
      <h3>Total: {{ total() | currency:'INR' }}</h3>
      <button (click)="checkout()" [disabled]="busy()">Place order</button>
    }
  `
})
export class Cart {
  private http = inject(HttpClient);
  private router = inject(Router);
  lines = signal<CartLine[]>([]);
  total = computed(() => this.lines().reduce((sum, l) => sum + l.price * l.quantity, 0));
  message = signal('');
  busy = signal(false);

  constructor() { this.load(); }

  load() {
    this.http.get<CartLine[]>('/api/cart').subscribe(list => this.lines.set(list));
  }

  setQuantity(line: CartLine, quantity: number) {
    this.http.post('/api/cart', { productId: line.productId, quantity }).subscribe({
      next: () => this.load(),
      error: () => this.message.set('Not enough stock.')
    });
  }

  remove(line: CartLine) {
    this.http.delete(`/api/cart/${line.id}`).subscribe(() => this.load());
  }

  checkout() {
    this.busy.set(true);
    this.http.post('/api/orders', {}).subscribe({
      next: () => this.router.navigate(['/orders']),
      error: () => {
        this.busy.set(false);
        this.message.set('Checkout failed. An item may be out of stock.');
      }
    });
  }
}