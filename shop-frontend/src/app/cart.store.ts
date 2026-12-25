import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { errorMessage } from './format';
import { CartLine, ProductCard, Quote } from './models';
import { Toasts } from './toast';

const GUEST = 'na-guest-cart';
const PROMO_KEY = 'na-promo';

function readPromo(): string {
  try {
    return sessionStorage.getItem(PROMO_KEY) ?? '';
  } catch {
    return '';
  }
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private toasts = inject(Toasts);

  lines = signal<CartLine[]>([]);
  quote = signal<Quote | null>(null);
  promoCode = signal(readPromo());
  promoError = signal('');
  open = signal(false);
  busy = signal(false);
  count = computed(() => this.lines().reduce((sum, line) => sum + line.quantity, 0));

  private timer = 0;

  constructor() { this.refresh(); }

  refresh() {
    if (!this.auth.loggedIn()) {
      this.lines.set(this.readGuest());
      this.scheduleQuote();
      return;
    }
    this.http.get<CartLine[]>('/api/cart').subscribe({
      next: list => {
        this.lines.set(list);
        this.scheduleQuote();
      },
      error: () => this.toasts.show('Could not load your cart.')
    });
  }

  add(product: ProductCard, quantity = 1) {
    const existing = this.lines().find(line => line.productId === product.id);
    const next = (existing?.quantity ?? 0) + quantity;
    if (product.stock <= 0 || next > product.stock) {
      this.toasts.show(product.stock <= 0 ? 'That size is sold out.' : `Only ${product.stock} left.`);
      return;
    }
    const line: CartLine = existing ?? {
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: 0,
      stock: product.stock,
      imageUrl: product.imageUrl,
      slug: product.slug,
      unit: product.variantLabel || product.unit
    };
    this.writeQuantity(line, next);
    this.open.set(true);
  }

  close() {
    this.open.set(false);
  }

  openDrawer() {
    this.open.set(true);
  }

  resetAfterOrder() {
    this.lines.set([]);
    this.quote.set(null);
    this.setPromo('');
    this.promoError.set('');
    this.open.set(false);
    if (!this.auth.loggedIn()) {
      localStorage.removeItem(GUEST);
    }
  }

  clearPromo() {
    this.setPromo('');
    this.promoError.set('');
  }

  setQuantity(line: CartLine, quantity: number) {
    if (quantity < 1) {
      this.remove(line);
      return;
    }
    if (quantity > line.stock) {
      this.toasts.show(`Only ${line.stock} left.`);
      return;
    }
    this.writeQuantity(line, quantity);
  }

  remove(line: CartLine) {
    const previous = this.lines();
    this.lines.set(previous.filter(item => item.productId !== line.productId));
    this.persistGuest();
    this.scheduleQuote();
    const undo = () => this.writeQuantity(line, line.quantity);
    if (!this.auth.loggedIn() || line.id == null) {
      this.toasts.show(`Removed ${line.name}`, { label: 'Undo', run: undo });
      return;
    }
    this.http.delete(`/api/cart/${line.id}`).subscribe({
      next: () => this.toasts.show(`Removed ${line.name}`, {
        label: 'Undo',
        run: () => this.writeQuantity(line, line.quantity)
      }),
      error: () => {
        this.lines.set(previous);
        this.scheduleQuote();
        this.toasts.show('Could not remove that item.');
      }
    });
  }

  applyPromo(code: string) {
    this.setPromo(code.trim());
    this.promoError.set('');
    this.scheduleQuote();
  }

  mergeGuest() {
    const guest = this.readGuest();
    if (!guest.length) {
      this.refresh();
      return;
    }
    this.http.get<CartLine[]>('/api/cart').subscribe({
      next: existing => {
        const calls = guest.map(line => {
          const found = existing.find(item => item.productId === line.productId);
          const quantity = Math.min((found?.quantity ?? 0) + line.quantity, line.stock || line.quantity);
          return this.http.post('/api/cart', { productId: line.productId, quantity });
        });
        if (!calls.length) {
          this.refresh();
          return;
        }
        let left = calls.length;
        for (const call of calls) {
          call.subscribe({
            complete: () => {
              left -= 1;
              if (left === 0) {
                localStorage.removeItem(GUEST);
                this.refresh();
              }
            }
          });
        }
      },
      error: () => this.refresh()
    });
  }

  private writeQuantity(line: CartLine, quantity: number) {
    const previous = this.lines();
    const next = previous.some(item => item.productId === line.productId)
      ? previous.map(item => item.productId === line.productId ? { ...item, quantity } : item)
      : [...previous, { ...line, quantity }];
    this.lines.set(next);
    this.persistGuest();
    this.scheduleQuote();
    if (!this.auth.loggedIn()) return;
    this.http.post<CartLine>('/api/cart', { productId: line.productId, quantity }).subscribe({
      next: saved => {
        this.lines.update(items => items.map(item => item.productId === saved.productId ? saved : item));
      },
      error: (err) => {
        this.lines.set(previous);
        this.persistGuest();
        this.scheduleQuote();
        this.toasts.show(errorMessage(err, 'Could not update the cart.'));
      }
    });
  }

  private scheduleQuote() {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.quoteNow(), 180);
  }

  private quoteNow() {
    const lines = this.lines();
    if (!lines.length) {
      this.quote.set(null);
      this.promoError.set('');
      return;
    }
    this.http.post<Quote>('/api/pricing/quote', {
      lines: lines.map(line => ({ productId: line.productId, quantity: line.quantity })),
      promoCode: this.promoCode() || null
    }).subscribe({
      next: quote => {
        this.quote.set(quote);
        if (quote.promoCode) this.promoError.set('');
        this.lines.update(current => current.map(line => {
          const priced = quote.lines.find(item => item.productId === line.productId);
          return priced ? { ...line, price: priced.price, stock: priced.stock, name: priced.name } : line;
        }));
      },
      error: (err) => {
        const message = errorMessage(err, 'Could not price this basket.');
        if (this.promoCode()) {
          this.setPromo('');
          this.promoError.set(message);
          this.quoteNow();
          return;
        }
        this.promoError.set(message);
      }
    });
  }

  private setPromo(code: string) {
    this.promoCode.set(code);
    try {
      if (code) sessionStorage.setItem(PROMO_KEY, code);
      else sessionStorage.removeItem(PROMO_KEY);
    } catch {
      // Storage can be unavailable in private modes; the in-memory value still works.
    }
  }

  private persistGuest() {
    if (this.auth.loggedIn()) return;
    localStorage.setItem(GUEST, JSON.stringify(this.lines()));
  }

  private readGuest(): CartLine[] {
    try {
      const raw = localStorage.getItem(GUEST);
      return raw ? JSON.parse(raw) as CartLine[] : [];
    } catch {
      return [];
    }
  }
}
