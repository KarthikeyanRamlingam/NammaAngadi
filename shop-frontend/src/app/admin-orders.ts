import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage, formatDate, orderStatusLabel } from './format';
import { Icon } from './icon';
import { AdminOrder } from './models';
import { Seo } from './seo';
import { Toasts } from './toast';
import { EmptyState } from './ui';

const STATUSES = ['PENDING_PAYMENT', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;

@Component({
  selector: 'app-admin-orders',
  imports: [CurrencyPipe, RouterLink, Icon, EmptyState],
  template: `
    <div class="admin-page">
      <header class="admin-page-head">
        <div>
          <span class="eyebrow">Studio console</span>
          <h1>Orders</h1>
          <p class="muted">Follow every order from payment to delivery.</p>
        </div>
        <div class="admin-head-actions">
          <a class="btn btn-outline btn-sm" routerLink="/admin"><app-icon name="grid" [size]="15" /> Overview</a>
          <button type="button" class="btn btn-sm" (click)="load()" [disabled]="loading()">
            <app-icon name="refresh" [size]="15" /> {{ loading() ? 'Refreshing…' : 'Refresh' }}
          </button>
        </div>
      </header>

      <section class="stat-grid" aria-label="Order statistics">
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="orders" [size]="19" /></span>
          <span class="stat-label">All orders</span>
          <strong>{{ orders().length }}</strong>
          <small>{{ countOf('PENDING_PAYMENT') }} awaiting payment</small>
        </article>
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="truck" [size]="19" /></span>
          <span class="stat-label">In fulfilment</span>
          <strong>{{ countOf('PAID') + countOf('SHIPPED') }}</strong>
          <small>{{ countOf('PAID') }} to pack · {{ countOf('SHIPPED') }} on the way</small>
        </article>
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="check" [size]="19" /></span>
          <span class="stat-label">Delivered</span>
          <strong>{{ countOf('DELIVERED') }}</strong>
          <small>{{ countOf('CANCELLED') }} cancelled</small>
        </article>
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="card" [size]="19" /></span>
          <span class="stat-label">Net revenue</span>
          <strong>{{ revenue() | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
          <small>Paid, shipped &amp; delivered orders</small>
        </article>
      </section>

      <section class="card-panel">
        <div class="row between wrap gap admin-section-head">
          <div class="filter-tabs" role="tablist" aria-label="Filter orders by status">
            <button type="button" role="tab" [attr.aria-selected]="filter() === 'ALL'" [class.active]="filter() === 'ALL'" (click)="filter.set('ALL')">
              All <span>{{ orders().length }}</span>
            </button>
            @for (status of statuses; track status) {
              <button type="button" role="tab" [attr.aria-selected]="filter() === status" [class.active]="filter() === status" (click)="filter.set(status)">
                {{ label(status) }} <span>{{ countOf(status) }}</span>
              </button>
            }
          </div>
          <div class="admin-search">
            <app-icon name="search" [size]="16" />
            <input type="search" placeholder="Search order # or customer…" aria-label="Search orders"
                   [value]="search()" (input)="onSearch($event)" />
          </div>
        </div>

        @if (loading() && !orders().length) {
          <div class="admin-table-skel" aria-busy="true">
            @for (i of [1, 2, 3, 4, 5]; track i) { <div class="skel skel-line w-90"></div> }
          </div>
        } @else if (error()) {
          <div class="error-state">
            <app-icon name="refresh" [size]="26" />
            <h2>We couldn't load orders</h2>
            <p>{{ error() }}</p>
            <button type="button" class="btn" (click)="load()">Try again</button>
          </div>
        } @else if (!visible().length) {
          <div class="admin-empty">
            <app-empty-state icon="orders"
              [title]="orders().length ? 'No orders match this view' : 'No orders yet'"
              [text]="orders().length ? 'Try another status or clear the search.' : 'Orders will appear here as customers check out.'"
              [actionLabel]="orders().length ? 'Show all orders' : ''"
              (action)="clearFilters()" />
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Placed</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Items</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (a of visible(); track a.order.id) {
                  <tr>
                    <td><strong>#{{ a.order.id }}</strong></td>
                    <td>{{ date(a.order.createdAt) }}</td>
                    <td>{{ a.email }}</td>
                    <td>
                      <span>{{ a.order.items.length }} {{ a.order.items.length === 1 ? 'item' : 'items' }}</span>
                      <small class="order-items-hint">{{ itemNames(a) }}</small>
                    </td>
                    <td>
                      <strong>{{ a.order.total | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                      @if (a.order.discount) { <small class="muted">−{{ a.order.discount | currency: 'INR' : 'symbol' : '1.0-0' }} off</small> }
                    </td>
                    <td><span class="pill" [attr.data-status]="a.order.status">{{ label(a.order.status) }}</span></td>
                    <td>
                      @if (a.order.status === 'PAID') {
                        <button type="button" class="btn btn-sm" [disabled]="busyId() === a.order.id" (click)="update(a, 'SHIPPED')">
                          <app-icon name="truck" [size]="14" /> {{ busyId() === a.order.id ? 'Saving…' : 'Mark shipped' }}
                        </button>
                      } @else if (a.order.status === 'SHIPPED') {
                        <button type="button" class="btn btn-sm" [disabled]="busyId() === a.order.id" (click)="update(a, 'DELIVERED')">
                          <app-icon name="check" [size]="14" /> {{ busyId() === a.order.id ? 'Saving…' : 'Mark delivered' }}
                        </button>
                      } @else {
                        <span class="muted">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `
})
export class AdminOrders {
  private http = inject(HttpClient);
  private toasts = inject(Toasts);
  private seo = inject(Seo);

  statuses = STATUSES;
  orders = signal<AdminOrder[]>([]);
  loading = signal(true);
  error = signal('');
  filter = signal('ALL');
  search = signal('');
  busyId = signal<number | null>(null);

  visible = computed(() => {
    const status = this.filter();
    const term = this.search().trim().toLowerCase();
    return this.orders().filter(a => {
      const statusOk = status === 'ALL' || a.order.status === status;
      const searchOk = !term ||
        String(a.order.id).includes(term) ||
        a.email.toLowerCase().includes(term) ||
        (a.order.shipName ?? '').toLowerCase().includes(term) ||
        (a.order.shipCity ?? '').toLowerCase().includes(term);
      return statusOk && searchOk;
    });
  });

  revenue = computed(() =>
    this.orders()
      .filter(a => ['PAID', 'SHIPPED', 'DELIVERED'].includes(a.order.status))
      .reduce((sum, a) => sum + Number(a.order.total), 0)
  );

  constructor() {
    this.seo.set('Orders', 'Manage customer orders at NAMMAANGADI Studio.');
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.http.get<AdminOrder[]>('/api/admin/orders').subscribe({
      next: list => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(errorMessage(err, 'Please try refreshing the page.'));
      }
    });
  }

  countOf(status: string): number {
    return this.orders().filter(a => a.order.status === status).length;
  }

  label(status: string): string {
    return orderStatusLabel(status);
  }

  date(value: string): string {
    return formatDate(value);
  }

  itemNames(a: AdminOrder): string {
    return a.order.items.map(i => `${i.name} × ${i.quantity}`).join(', ');
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  clearFilters() {
    this.filter.set('ALL');
    this.search.set('');
  }

  update(a: AdminOrder, status: 'SHIPPED' | 'DELIVERED') {
    this.busyId.set(a.order.id);
    this.http.put(`/api/admin/orders/${a.order.id}/status`, { status }).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toasts.show(`Order #${a.order.id} marked ${status.toLowerCase()}.`);
        this.load();
      },
      error: err => {
        this.busyId.set(null);
        this.toasts.show(errorMessage(err, 'Could not update the order.'));
      }
    });
  }
}
