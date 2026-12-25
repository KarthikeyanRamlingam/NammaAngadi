import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDate, orderStatusLabel } from './format';
import { Icon } from './icon';
import { StoreOrder } from './models';
import { PayClient } from './pay.service';
import { Seo } from './seo';
import { Toasts } from './toast';
import { ConfirmDialog, EmptyState } from './ui';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, CurrencyPipe, Icon, EmptyState, ConfirmDialog],
  template: `
    <div class="container page">
      <header class="page-head">
        <div>
          <span class="eyebrow">Your account</span>
          <h1>My Orders</h1>
          <p class="muted">Track deliveries, complete pending payments and revisit past purchases.</p>
        </div>
        <a class="link-arrow" routerLink="/account"><app-icon name="user" [size]="15" /> Account &amp; addresses</a>
      </header>

      @if (loading()) {
        <div class="orders-list" aria-busy="true" aria-label="Loading orders">
          @for (i of [1, 2, 3]; track i) {
            <div class="card-panel order-card">
              <div class="skel skel-line w-30"></div>
              <div class="skel skel-line w-60"></div>
              <div class="skel skel-line w-40"></div>
            </div>
          }
        </div>
      } @else if (error()) {
        <div class="error-state">
          <app-icon name="refresh" [size]="26" />
          <h2>We couldn't load your orders</h2>
          <p>{{ error() }}</p>
          <button type="button" class="btn" (click)="load()">Try again</button>
        </div>
      } @else if (!orders().length) {
        <div class="card-panel empty-panel">
          <app-empty-state
            icon="orders"
            title="No orders yet"
            text="When you place an order, it will appear here with live status updates."
            actionLabel="Start shopping"
            [actionLink]="['/shop']" />
        </div>
      } @else {
        @if (orders().length > 1) {
          <div class="filter-tabs" role="tablist" aria-label="Filter orders by status">
            <button type="button" role="tab" [attr.aria-selected]="filter() === 'ALL'" [class.active]="filter() === 'ALL'" (click)="filter.set('ALL')">
              All <span>{{ orders().length }}</span>
            </button>
            @for (tab of statusTabs(); track tab) {
              <button type="button" role="tab" [attr.aria-selected]="filter() === tab" [class.active]="filter() === tab" (click)="filter.set(tab)">
                {{ label(tab) }} <span>{{ countOf(tab) }}</span>
              </button>
            }
          </div>
        }

        <div class="orders-list">
          @for (order of visibleOrders(); track order.id) {
            <article class="card-panel order-card">
              <header class="order-card-head">
                <div>
                  <span class="eyebrow">Order #{{ order.id }}</span>
                  <h2>{{ order.items.length }} {{ order.items.length === 1 ? 'item' : 'items' }} · {{ order.total | currency: 'INR' : 'symbol' : '1.0-0' }}</h2>
                </div>
                <div class="order-head-meta">
                  <span class="pill" [attr.data-status]="order.status">{{ label(order.status) }}</span>
                  <span class="muted small">Placed {{ date(order.createdAt) }}</span>
                </div>
              </header>

              <div class="order-items-row">
                <div class="order-thumbs">
                  @for (item of order.items.slice(0, 4); track item.productId) {
                    <span class="order-thumb">
                      @if (item.imageUrl) {
                        <img [src]="item.imageUrl" [alt]="item.name" width="72" height="90" loading="lazy" />
                      } @else {
                        <span class="order-thumb-ph">NA</span>
                      }
                    </span>
                  }
                </div>
                <div class="order-item-names">
                  @for (item of order.items; track item.productId; let last = $last) {
                    <span>{{ item.name }} <small>× {{ item.quantity }}</small>@if (!last) {, }</span>
                  }
                </div>
              </div>

              <footer class="order-card-foot">
                @if (order.status === 'PENDING_PAYMENT') {
                  <div class="order-pending-note">
                    <app-icon name="lock" [size]="15" /> Payment pending — complete it to confirm your order.
                  </div>
                } @else {
                  <span class="muted small">{{ order.shipCity ? 'Ships to ' + order.shipCity : 'Delivered across India' }}</span>
                }
                <div class="order-actions">
                  @if (order.status === 'PENDING_PAYMENT') {
                    <button type="button" class="btn btn-outline btn-sm" (click)="askCancel(order)">Cancel</button>
                    <button type="button" class="btn btn-sm" (click)="pay(order)">
                      Pay now <app-icon name="arrow-right" [size]="14" />
                    </button>
                  }
                  <a class="btn btn-outline btn-sm" [routerLink]="['/orders', order.id]">View details</a>
                </div>
              </footer>
            </article>
          } @empty {
            <div class="card-panel empty-panel">
              <app-empty-state icon="orders" title="No orders with this status" text="Try another filter to see your full order history."
                               actionLabel="Show all orders" (action)="filter.set('ALL')" />
            </div>
          }
        </div>
      }
    </div>

    <app-confirm-dialog
      [open]="cancelTarget() !== null"
      title="Cancel this order?"
      [message]="'Order #' + (cancelTarget()?.id ?? '') + ' will be cancelled and any reserved stock released.'"
      confirmLabel="Cancel order"
      cancelLabel="Keep order"
      [danger]="true"
      (confirmed)="confirmCancel()"
      (cancelled)="cancelTarget.set(null)" />
  `
})
export class Orders {
  private http = inject(HttpClient);
  private payClient = inject(PayClient);
  private toasts = inject(Toasts);
  private seo = inject(Seo);

  orders = signal<StoreOrder[]>([]);
  loading = signal(true);
  error = signal('');
  filter = signal('ALL');
  cancelTarget = signal<StoreOrder | null>(null);

  visibleOrders = computed(() => {
    const current = this.filter();
    return current === 'ALL' ? this.orders() : this.orders().filter(o => o.status === current);
  });

  statusTabs = computed(() => {
    const seen = new Set<string>();
    const tabs: string[] = [];
    for (const status of ['PENDING_PAYMENT', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED']) {
      if (this.orders().some(o => o.status === status) && !seen.has(status)) {
        seen.add(status);
        tabs.push(status);
      }
    }
    return tabs;
  });

  constructor() {
    this.seo.set('My Orders', 'Track your NAMMAANGADI orders and payments.');
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.http.get<StoreOrder[]>('/api/orders').subscribe({
      next: list => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(this.messageOf(err, 'Please check your connection and try again.'));
      }
    });
  }

  countOf(status: string): number {
    return this.orders().filter(o => o.status === status).length;
  }

  label(status: string): string {
    return orderStatusLabel(status);
  }

  date(value: string): string {
    return formatDate(value);
  }

  pay(order: StoreOrder) {
    this.payClient.start(order.id, () => this.load());
  }

  askCancel(order: StoreOrder) {
    this.cancelTarget.set(order);
  }

  confirmCancel() {
    const target = this.cancelTarget();
    if (!target) return;
    this.cancelTarget.set(null);
    this.http.post(`/api/orders/${target.id}/cancel`, {}).subscribe({
      next: () => {
        this.toasts.show(`Order #${target.id} cancelled.`);
        this.load();
      },
      error: err => this.toasts.show(this.messageOf(err, 'Could not cancel that order.'))
    });
  }

  private messageOf(err: unknown, fallback: string): string {
    const body = (err as { error?: unknown })?.error;
    if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>;
      if (typeof record['error'] === 'string') return record['error'];
    }
    return fallback;
  }
}
