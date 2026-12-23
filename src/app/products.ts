import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

interface Product { id: number; name: string; description: string; price: number; stock: number; }

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe],
  template: `
    <h2>Products</h2>
    <p>{{ message() }}</p>
    @for (p of products(); track p.id) {
      <div>
        <strong>{{ p.name }}</strong> - {{ p.price | currency:'INR' }}
        <button (click)="add(p)" [disabled]="p.stock === 0">Add to cart</button>
      </div>
    } @empty {
      <p>No products yet.</p>
    }
  `
})
export class Products {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  products = signal<Product[]>([]);
  message = signal('');

  constructor() {
    this.http.get<Product[]>('/api/products').subscribe({
      next: list => this.products.set(list),
      error: () => this.message.set('Could not load products. Is the backend running?')
    });
  }

  add(p: Product) {
    if (!this.auth.loggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    this.http.post('/api/cart', { productId: p.id, quantity: 1 }).subscribe({
      next: () => this.message.set(`${p.name} added to cart`),
      error: () => this.message.set('Could not add. Try logging in again.')
    });
  }
}