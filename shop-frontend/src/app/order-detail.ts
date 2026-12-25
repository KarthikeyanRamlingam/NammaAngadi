import { CurrencyPipe, Location } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { errorMessage, formatDate, orderStatusLabel } from './format';
import { Icon } from './icon';
import { StoreOrder } from './models';
import { PayClient } from './pay.service';
import { Seo } from './seo';
import { Toasts } from './toast';
import { Breadcrumbs, ConfirmDialog, Crumb, EmptyState } from './ui';

@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, CurrencyPipe, Icon, Breadcrumbs, EmptyState, ConfirmDialog],
  template: `
    <div class="container page">
      <app-breadcrumbs [items]="crumbs()" />

      @if (loading() && !order()) {
        <div class="order-detail-layout" aria-busy="true" aria-label="Loading order">
          <div class="card-panel">
            <div class="skel skel-line w-40"></div>
            <div class="skel skel-line w-70"></div>
            <div class="skel skel-block"></div>
            <div class="skel skel-line w-60"></div>
          </div>
          <div class="card-panel">
            <div class="skel skel-line w-60"></div>
            <div class="skel skel-line w-80"></div>
            <div class="skel skel-line w-40"></div>
          </div>
        </div>
      } @else if (error()) {
        <div class="card-panel empty-panel">
          <app-empty-state
            icon="orders"
            title="We couldn't find that order"
            [text]="error()"
            actionLabel="Back to my orders"
            [actionLink]="['/orders']" />
        </div>
      } @else if (order(); as o) {
        @if (justPlaced()) {
          <div class="success-banner" role="status">
            <span class="success-icon"><app-icon [name]="o.status === 'PENDING_PAYMENT' ? 'lock' : 'check'" [size]="22" /></span>
            <div>
              <strong>{{ o.status === 'PENDING_PAYMENT' ? 'Order placed — one step left' : 'Thank you for your order!' }}</strong>
              <p>
                @if (o.status === 'PENDING_PAYMENT') {
                  Complete payment to confirm order #{{ o.id }}. If the payment window didn't open, use “Pay now” below.
                } @else {
                  Order #{{ o.id }} is confirmed. We'll keep you updated as it makes its way to you.
                }
              </p>
            </div>
          </div>
        }

        <header class="order-detail-head">
          <div>
            <span class="eyebrow">Order details</span>
            <h1>Order #{{ o.id }}</h1>
            <p class="muted">Placed on {{ date(o.createdAt) }} · {{ o.items.length }} {{ o.items.length === 1 ? 'item' : 'items' }}</p>
          </div>
          <div class="order-detail-head-right">
            <span class="pill" [attr.data-status]="o.status">{{ label(o.status) }}</span>
            <a class="link-arrow" routerLink="/orders"><app-icon name="arrow-left" [size]="15" /> All orders</a>
          </div>
        </header>

        @if (o.status === 'PENDING_PAYMENT') {
          <div class="pending-banner" role="status">
            <div>
              <strong><app-icon name="lock" [size]="16" /> Payment pending</strong>
              <p>Your items are reserved. Complete payment of {{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }} to confirm this order.</p>
            </div>
            <div class="pending-actions">
              <button type="button" class="btn" (click)="pay(o)">Pay now <app-icon name="arrow-right" [size]="15" /></button>
              <button type="button" class="btn btn-outline" (click)="cancelTarget.set(o)">Cancel order</button>
            </div>
          </div>
        } @else if (o.status === 'CANCELLED') {
          <div class="alert-banner" role="status">
            <app-icon name="close" [size]="16" /> This order was cancelled and the stock was released.
          </div>
        }

        @if (o.status !== 'CANCELLED') {
          <ol class="order-progress" aria-label="Order progress">
            <li class="done"><span class="dot"><app-icon name="check" [size]="13" /></span><div><strong>Order placed</strong><small>{{ date(o.createdAt) }}</small></div></li>
            <li [class.done]="step() >= 1"><span class="dot">@if (step() >= 1) { <app-icon name="check" [size]="13" /> }</span><div><strong>Payment confirmed</strong><small>{{ step() >= 1 ? 'Payment received' : 'Awaiting payment' }}</small></div></li>
            <li [class.done]="step() >= 2"><span class="dot">@if (step() >= 2) { <app-icon name="check" [size]="13" /> }</span><div><strong>Shipped</strong><small>{{ step() >= 2 ? 'On the way' : 'Being packed' }}</small></div></li>
            <li [class.done]="step() >= 3"><span class="dot">@if (step() >= 3) { <app-icon name="check" [size]="13" /> }</span><div><strong>Delivered</strong><small>{{ step() >= 3 ? 'Delivered' : 'Awaiting delivery' }}</small></div></li>
          </ol>
        }

        <div class="order-detail-layout">
          <div class="order-detail-main">
            <section class="card-panel">
              <h2>Items in this order</h2>
              <ul class="order-lines">
                @for (item of o.items; track item.productId) {
                  <li>
                    <span class="order-line-thumb">
                      @if (item.imageUrl) {
                        <img [src]="item.imageUrl" [alt]="item.name" width="84" height="105" loading="lazy" />
                      } @else {
                        <span class="order-thumb-ph">NA</span>
                      }
                    </span>
                    <div class="order-line-copy">
                      <span class="order-line-name">{{ item.name }}</span>
                      <span class="muted small">Qty {{ item.quantity }} · {{ item.price | currency: 'INR' : 'symbol' : '1.0-0' }} each</span>
                    </div>
                    <strong class="order-line-total">{{ item.price * item.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                  </li>
                }
              </ul>
            </section>

            <section class="card-panel">
              <h2>Delivery address</h2>
              @if (o.shipName) {
                <address class="ship-address">
                  <strong>{{ o.shipName }}</strong>
                  <span>{{ o.shipLine1 }}</span>
                  <span>{{ o.shipCity }}, {{ o.shipState }} — {{ o.shipPincode }}</span>
                  @if (o.shipPhone) { <span>Phone: {{ o.shipPhone }}</span> }
                </address>
              } @else {
                <p class="muted">No delivery address was recorded for this order.</p>
              }
            </section>
          </div>

          <aside class="order-detail-side">
            <section class="card-panel">
              <h2>Payment summary</h2>
              <dl class="summary-list">
                <div><dt>Subtotal</dt><dd>{{ o.subtotal | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
                @if (o.discount) {
                  <div class="discount-row">
                    <dt>Discount @if (o.promoCode) { <span class="promo-tag">{{ o.promoCode }}</span> }</dt>
                    <dd>− {{ o.discount | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
                  </div>
                }
                <div><dt>Delivery</dt><dd>{{ o.shipping === 0 ? 'Free' : (o.shipping | currency: 'INR' : 'symbol' : '1.0-0') }}</dd></div>
                <div class="summary-total"><dt>Total</dt><dd>{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              </dl>
              @if (o.status === 'PENDING_PAYMENT') {
                <button type="button" class="btn btn-block" (click)="pay(o)">Pay now</button>
              }
            </section>

            <section class="card-panel order-help">
              <h2>Need help?</h2>
              <p class="muted small">Our studio team is happy to help with sizing, delivery or payment questions. Have your order number #{{ o.id }} ready.</p>
              <div class="order-help-rows">
                <span><app-icon name="truck" [size]="16" /> Free delivery above ₹999</span>
                <span><app-icon name="shield" [size]="16" /> Secure Razorpay payments</span>
                <span><app-icon name="refresh" [size]="16" /> Size guidance on every style</span>
              </div>
            </section>
          </aside>
        </div>
      }
    </div>

    <app-confirm-dialog
      [open]="cancelTarget() !== null"
      title="Cancel this order?"
      [message]="'Order #' + (cancelTarget()?.id ?? '') + ' will be cancelled and the reserved stock released.'"
      confirmLabel="Cancel order"
      cancelLabel="Keep order"
      [danger]="true"
      (confirmed)="confirmCancel()"
      (cancelled)="cancelTarget.set(null)" />
  `
})
export class OrderDetail {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private payClient = inject(PayClient);
  private toasts = inject(Toasts);
  private seo = inject(Seo);
  private location = inject(Location);

  order = signal<StoreOrder | null>(null);
  loading = signal(true);
  error = signal('');
  justPlaced = signal(false);
  cancelTarget = signal<StoreOrder | null>(null);

  private autoPayAttempted = false;

  step = computed(() => {
    switch (this.order()?.status) {
      case 'PAID': return 1;
      case 'SHIPPED': return 2;
      case 'DELIVERED': return 3;
      default: return 0;
    }
  });

  crumbs = computed<Crumb[]>(() => [
    { label: 'Home', link: ['/'] },
    { label: 'My Orders', link: ['/orders'] },
    { label: `Order #${this.order()?.id ?? ''}` }
  ]);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const id = Number(params.get('id'));
      if (Number.isFinite(id) && id > 0) {
        this.justPlaced.set(this.route.snapshot.queryParamMap.get('placed') === '1');
        this.load(id);
      } else {
        this.loading.set(false);
        this.error.set('That order reference is not valid.');
      }
    });
  }

  load(id: number) {
    this.loading.set(true);
    this.error.set('');
    this.http.get<StoreOrder>(`/api/orders/${id}`).subscribe({
      next: order => {
        this.order.set(order);
        this.loading.set(false);
        this.seo.set(`Order #${order.id}`, 'Order details and status at NAMMAANGADI.');
        this.maybeAutoPay(order);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(errorMessage(err, 'This order may belong to another account or no longer exists.'));
      }
    });
  }

  private maybeAutoPay(order: StoreOrder) {
    const wantPay = this.route.snapshot.queryParamMap.get('pay') === '1';
    if (!wantPay || this.autoPayAttempted || order.status !== 'PENDING_PAYMENT') return;
    this.autoPayAttempted = true;
    this.location.replaceState('/orders/' + order.id);
    setTimeout(() => this.pay(order), 250);
  }

  pay(order: StoreOrder) {
    this.payClient.start(order.id, () => this.load(order.id));
  }

  confirmCancel() {
    const target = this.cancelTarget();
    if (!target) return;
    this.cancelTarget.set(null);
    this.http.post(`/api/orders/${target.id}/cancel`, {}).subscribe({
      next: () => {
        this.toasts.show(`Order #${target.id} cancelled.`);
        this.load(target.id);
      },
      error: err => this.toasts.show(errorMessage(err, 'Could not cancel that order.'))
    });
  }

  label(status: string): string {
    return orderStatusLabel(status);
  }

  date(value: string): string {
    return formatDate(value);
  }
}
