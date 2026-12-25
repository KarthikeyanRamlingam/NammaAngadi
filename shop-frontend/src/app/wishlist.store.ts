import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ProductCard } from './models';

const KEY = 'na-wishlist';

@Injectable({ providedIn: 'root' })
export class WishlistStore {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  items = signal<ProductCard[]>([]);

  constructor() { this.refresh(); }

  refresh() {
    if (!this.auth.loggedIn()) {
      this.items.set(this.read());
      return;
    }
    this.http.get<ProductCard[]>('/api/wishlist').subscribe({
      next: list => this.items.set(list),
      error: () => this.items.set([])
    });
  }

  has(id: number) {
    return this.items().some(item => item.id === id);
  }

  toggle(product: ProductCard) {
    const exists = this.has(product.id);
    if (!this.auth.loggedIn()) {
      const next = exists ? this.items().filter(item => item.id !== product.id) : [product, ...this.items()];
      this.items.set(next);
      localStorage.setItem(KEY, JSON.stringify(next));
      return;
    }
    this.items.set(exists ? this.items().filter(item => item.id !== product.id) : [product, ...this.items()]);
    const request = exists
      ? this.http.delete(`/api/wishlist/${product.id}`)
      : this.http.post(`/api/wishlist`, { productId: product.id });
    request.subscribe({ error: () => this.refresh() });
  }

  merge() {
    const local = this.read();
    if (!local.length) {
      this.refresh();
      return;
    }
    let pending = local.length;
    for (const item of local) {
      this.http.post(`/api/wishlist`, { productId: item.id }).subscribe({
        complete: () => {
          pending -= 1;
          if (pending === 0) {
            localStorage.removeItem(KEY);
            this.refresh();
          }
        }
      });
    }
  }

  private read(): ProductCard[] {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) as ProductCard[] : [];
    } catch {
      return [];
    }
  }
}
