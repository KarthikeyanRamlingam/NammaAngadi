import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

declare const Razorpay: any;

interface Order {
  id: number; status: string; total: number;
  items: { productId: number; name: string; quantity: number; price: number }[];
}

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe],
  template: `
    <h2>My orders</h2>
    <p>{{ message() }}</p>
    @for (o of orders(); track o.id) {
      <div>
        <h3>Order #{{ o.id }} - {{ o.status }} - {{ o.total | currency:'INR' }}</h3>
        @for (i of o.items; track i.productId) {
          <div>{{ i.name }} x {{ i.quantity }}</div>
        }
        @if (o.status === 'PENDING_PAYMENT') {
          <button (click)="pay(o)">Pay now</button>
          <button (click)="cancel(o)">Cancel</button>
        }
      </div>
    } @empty {
      <p>No orders yet.</p>
    }
  `
})
export class Orders {
  private http = inject(HttpClient);
  orders = signal<Order[]>([]);
  message = signal('');

  constructor() { this.load(); }

  load() {
    this.http.get<Order[]>('/api/orders').subscribe(list => this.orders.set(list));
  }

  pay(order: Order) {
    this.http.post<any>(`/api/payments/${order.id}/create`, {}).subscribe({
      next: p => new Razorpay({
        key: p.keyId,
        order_id: p.razorpayOrderId,
        amount: p.amount,
        currency: p.currency,
        name: 'My Shop',
        handler: (r: any) => this.verify(r)
      }).open(),
      error: () => this.message.set('Could not start payment. Check the backend keys.')
    });
  }

  verify(r: any) {
    this.http.post('/api/payments/verify', {
      razorpayOrderId: r.razorpay_order_id,
      paymentId: r.razorpay_payment_id,
      signature: r.razorpay_signature
    }).subscribe({
      next: () => { this.message.set('Payment successful!'); this.load(); },
      error: () => this.message.set('Payment could not be verified.')
    });
  }

  cancel(order: Order) {
    this.http.post(`/api/orders/${order.id}/cancel`, {}).subscribe(() => this.load());
  }
}