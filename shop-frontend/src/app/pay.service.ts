import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Toasts } from './toast';

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckout {
  open(): void;
}

declare const Razorpay: new (options: Record<string, unknown>) => RazorpayCheckout;

/**
 * The server prices every payment from the stored order total.
 * Razorpay is the current provider; a second provider only needs another
 * create/verify pair behind this same client method.
 */
@Injectable({ providedIn: 'root' })
export class PayClient {
  private http = inject(HttpClient);
  private toasts = inject(Toasts);

  start(orderId: number, onDone: () => void) {
    if (typeof Razorpay === 'undefined') {
      this.toasts.show('Payment script did not load. Refresh and try again.');
      return;
    }
    this.http.post<{ keyId: string; razorpayOrderId: string; amount: number; currency: string }>(
      `/api/payments/${orderId}/create`, {}
    ).subscribe({
      next: session => {
        const checkout = new Razorpay({
          key: session.keyId,
          order_id: session.razorpayOrderId,
          amount: session.amount,
          currency: session.currency,
          name: 'NAMMAANGADI',
          description: `Order #${orderId}`,
          handler: (response: RazorpayResponse) => {
            this.http.post('/api/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature
            }).subscribe({
              next: () => {
                this.toasts.show('Payment received. Thank you for shopping with us.');
                onDone();
              },
              error: () => this.toasts.show('Payment could not be verified. Please contact support.')
            });
          }
        });
        checkout.open();
      },
      error: () => this.toasts.show('Could not start payment. Please try again in a moment.')
    });
  }
}
