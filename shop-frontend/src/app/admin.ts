import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Catalog } from './catalog.service';
import { errorMessage, formatDate, orderStatusLabel } from './format';
import { Icon } from './icon';
import { AdminOrder, Category, RawProduct } from './models';
import { Seo } from './seo';
import { Toasts } from './toast';
import { ConfirmDialog, EmptyState } from './ui';

const PAGE_SIZE = 8;

@Component({
  selector: 'app-admin',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink, Icon, ConfirmDialog, EmptyState],
  template: `
    <div class="admin-page">
      <header class="admin-page-head">
        <div>
          <span class="eyebrow">Studio console</span>
          <h1>Overview</h1>
          <p class="muted">Live catalogue, inventory and sales at a glance.</p>
        </div>
        <div class="admin-head-actions">
          <a class="btn btn-outline btn-sm" routerLink="/" target="_blank"><app-icon name="box" [size]="15" /> View store</a>
          <button type="button" class="btn btn-sm" (click)="reload()" [disabled]="loading()">
            <app-icon name="refresh" [size]="15" /> {{ loading() ? 'Refreshing…' : 'Refresh' }}
          </button>
        </div>
      </header>

      @if (error()) {
        <div class="alert-banner" role="alert"><app-icon name="close" [size]="16" /> {{ error() }}</div>
      }

      <!-- Stats -->
      <section class="stat-grid" aria-label="Store statistics">
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="card" [size]="19" /></span>
          <span class="stat-label">Net revenue</span>
          <strong>{{ stats().revenue | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
          <small>{{ stats().paidOrders }} paid {{ stats().paidOrders === 1 ? 'order' : 'orders' }}</small>
        </article>
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="orders" [size]="19" /></span>
          <span class="stat-label">Orders</span>
          <strong>{{ stats().totalOrders }}</strong>
          <small>{{ stats().pendingOrders }} awaiting payment · {{ stats().cancelledOrders }} cancelled</small>
        </article>
        <article class="stat-card">
          <span class="stat-icon"><app-icon name="tag" [size]="19" /></span>
          <span class="stat-label">Catalogue</span>
          <strong>{{ stats().styleCount }} styles</strong>
          <small>{{ stats().productCount }} SKUs across {{ categories().length }} categories</small>
        </article>
        <article class="stat-card" [class.warn]="stats().lowStock.length > 0">
          <span class="stat-icon"><app-icon name="box" [size]="19" /></span>
          <span class="stat-label">Inventory alerts</span>
          <strong>{{ stats().lowStock.length }} low stock</strong>
          <small>{{ stats().outOfStock }} sold out · {{ stats().inStock }} in stock</small>
        </article>
      </section>

      <!-- Insights -->
      <div class="admin-insights">
        <section class="card-panel">
          <div class="row between">
            <h2>Catalogue by category</h2>
            <span class="muted small">{{ stats().productCount }} SKUs</span>
          </div>
          <div class="bar-list">
            @for (row of categoryStats(); track row.id) {
              <div class="bar-row">
                <div class="row between">
                  <span>{{ row.name }}</span>
                  <span class="muted small">{{ row.count }} SKUs · {{ row.styles }} styles</span>
                </div>
                <div class="bar-track"><span [style.width.%]="row.share"></span></div>
              </div>
            } @empty {
              <p class="muted small">No categories yet.</p>
            }
          </div>
        </section>

        <section class="card-panel">
          <div class="row between">
            <h2>Order pipeline</h2>
            <a class="link-btn" routerLink="/admin/orders">Manage orders</a>
          </div>
          <div class="pipeline-grid">
            @for (row of statusStats(); track row.status) {
              <div class="pipeline-cell">
                <span class="pill" [attr.data-status]="row.status">{{ row.label }}</span>
                <strong>{{ row.count }}</strong>
                <small class="muted">{{ row.amount | currency: 'INR' : 'symbol' : '1.0-0' }}</small>
              </div>
            }
          </div>
        </section>
      </div>

      <!-- Products -->
      <section class="card-panel admin-products" aria-labelledby="products-admin-title">
        <div class="row between wrap gap admin-section-head">
          <div>
            <h2 id="products-admin-title">Products &amp; inventory</h2>
            <p class="muted small">{{ filtered().length }} of {{ products().length }} SKUs</p>
          </div>
          <div class="admin-tools">
            <div class="admin-search">
              <app-icon name="search" [size]="16" />
              <input type="search" placeholder="Search name, SKU, brand…" aria-label="Search products"
                     [value]="search()" (input)="onSearch($event)" />
            </div>
            <button type="button" class="btn btn-sm" (click)="openCreate()">
              <app-icon name="plus" [size]="15" /> Add product
            </button>
          </div>
        </div>

        @if (showForm()) {
          <form class="admin-product-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="row between">
              <h3>{{ editingId() ? 'Edit product #' + editingId() : 'New product' }}</h3>
              <button type="button" class="icon-btn" aria-label="Close product form" (click)="closeForm()">
                <app-icon name="close" [size]="18" />
              </button>
            </div>

            <div class="form-grid">
              <div class="field span-2">
                <label for="p-name">Product name *</label>
                <input id="p-name" type="text" formControlName="name" placeholder="e.g. Ivory Chikankari Kurta" [attr.aria-invalid]="invalid('name')" />
                @if (invalid('name')) { <p class="field-error">Product name is required.</p> }
              </div>
              <div class="field">
                <label for="p-category">Category</label>
                <select id="p-category" formControlName="categoryId">
                  <option [ngValue]="null">No category</option>
                  @for (cat of categories(); track cat.id) { <option [ngValue]="cat.id">{{ cat.name }}</option> }
                </select>
              </div>
              <div class="field">
                <label for="p-price">Price (₹) *</label>
                <input id="p-price" type="number" formControlName="price" min="1" step="1" placeholder="1999" [attr.aria-invalid]="invalid('price')" />
                @if (invalid('price')) { <p class="field-error">Enter a price greater than zero.</p> }
              </div>
              <div class="field">
                <label for="p-compare">MRP / compare at (₹)</label>
                <input id="p-compare" type="number" formControlName="compareAtPrice" min="0" step="1" placeholder="2999" />
              </div>
              <div class="field">
                <label for="p-stock">Stock *</label>
                <input id="p-stock" type="number" formControlName="stock" min="0" step="1" placeholder="12" [attr.aria-invalid]="invalid('stock')" />
                @if (invalid('stock')) { <p class="field-error">Stock must be zero or more.</p> }
              </div>
              <div class="field">
                <label for="p-sku">SKU</label>
                <input id="p-sku" type="text" formControlName="sku" placeholder="NA-FS-XX01" />
              </div>
              <div class="field">
                <label for="p-origin">Brand</label>
                <input id="p-origin" type="text" formControlName="origin" placeholder="e.g. Kashi Weaves" />
              </div>
              <div class="field">
                <label for="p-label">Size / variant label</label>
                <input id="p-label" type="text" formControlName="variantLabel" placeholder="M, UK 8, 100 ml…" />
              </div>
              <div class="field">
                <label for="p-group">Variant group</label>
                <input id="p-group" type="text" formControlName="variantGroup" placeholder="Groups sizes of one style" />
              </div>
              <div class="field span-2">
                <label for="p-image">Main image URL</label>
                <input id="p-image" type="url" formControlName="imageUrl" placeholder="https://…" />
              </div>
              <div class="field span-2">
                <label for="p-images">Gallery image URLs <span class="optional">(comma separated)</span></label>
                <input id="p-images" type="text" formControlName="images" placeholder="https://…, https://…" />
              </div>
              <div class="field span-2">
                <label for="p-desc">Short description</label>
                <textarea id="p-desc" rows="2" formControlName="description" placeholder="A one-line summary shown on the product page."></textarea>
              </div>
              <div class="field span-2">
                <label for="p-story">The story / care</label>
                <textarea id="p-story" rows="3" formControlName="story" placeholder="Fabric, fit and care details."></textarea>
              </div>
            </div>

            <label class="checkbox-row">
              <input type="checkbox" formControlName="featured" />
              <span>Feature this product on the storefront</span>
            </label>

            @if (formError()) {
              <div class="alert-banner" role="alert"><app-icon name="close" [size]="16" /> {{ formError() }}</div>
            }

            <div class="form-actions">
              <button type="submit" class="btn" [disabled]="saving()">{{ saving() ? 'Saving…' : (editingId() ? 'Update product' : 'Create product') }}</button>
              <button type="button" class="btn btn-outline" (click)="closeForm()">Cancel</button>
            </div>
          </form>
        }

        @if (loadingProducts() && !products().length) {
          <div class="admin-table-skel" aria-busy="true">
            @for (i of [1, 2, 3, 4, 5]; track i) { <div class="skel skel-line w-90"></div> }
          </div>
        } @else if (!filtered().length) {
          <div class="admin-empty">
            <app-empty-state icon="search" title="No products found"
              [text]="products().length ? 'Try a different search term.' : 'Add your first product to get started.'"
              [actionLabel]="products().length ? '' : 'Add product'" (action)="openCreate()" />
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col"><span class="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                @for (p of paged(); track p.id) {
                  <tr>
                    <td>
                      <div class="admin-product-cell">
                        @if (p.imageUrl) {
                          <img [src]="p.imageUrl" [alt]="''" width="48" height="60" loading="lazy" />
                        } @else {
                          <span class="admin-thumb-ph">NA</span>
                        }
                        <div>
                          <strong>{{ p.name }}</strong>
                          <small>
                            {{ p.origin || '—' }}
                            @if (p.variantLabel) { <span>· {{ p.variantLabel }}</span> }
                            <span>· {{ p.sku || 'No SKU' }}</span>
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{{ p.category?.name ?? 'Uncategorised' }}</td>
                    <td>
                      <strong>{{ p.price | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                      @if (p.compareAtPrice) { <small class="muted strike">{{ p.compareAtPrice | currency: 'INR' : 'symbol' : '1.0-0' }}</small> }
                    </td>
                    <td>
                      <span class="stock-badge" [class.out]="p.stock <= 0" [class.low]="p.stock > 0 && p.stock <= 4">
                        {{ p.stock <= 0 ? 'Sold out' : p.stock + ' in stock' }}
                      </span>
                    </td>
                    <td>
                      <div class="row-actions">
                        <button type="button" class="icon-btn sm" [attr.aria-label]="'Edit ' + p.name" (click)="openEdit(p)">
                          <app-icon name="edit" [size]="16" />
                        </button>
                        <button type="button" class="icon-btn sm danger" [attr.aria-label]="'Delete ' + p.name" (click)="deleteTarget.set(p)">
                          <app-icon name="trash" [size]="16" />
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalPages() > 1) {
            <nav class="pagination" aria-label="Products pagination">
              <button type="button" class="page-btn" [disabled]="page() === 1" (click)="goToPage(page() - 1)" aria-label="Previous page">
                <app-icon name="chevron-left" [size]="16" />
              </button>
              @for (n of pageNumbers(); track n) {
                <button type="button" class="page-btn" [class.active]="n === page()" [attr.aria-current]="n === page() ? 'page' : null"
                        (click)="goToPage(n)">{{ n }}</button>
              }
              <button type="button" class="page-btn" [disabled]="page() === totalPages()" (click)="goToPage(page() + 1)" aria-label="Next page">
                <app-icon name="chevron-right" [size]="16" />
              </button>
            </nav>
          }
        }
      </section>

      <!-- Lower grid -->
      <div class="admin-two-col">
        <section class="card-panel">
          <div class="row between">
            <h2>Recent orders</h2>
            <a class="link-btn" routerLink="/admin/orders">View all</a>
          </div>
          @if (recentOrders().length) {
            <div class="table-wrap">
              <table class="data-table compact">
                <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  @for (a of recentOrders(); track a.order.id) {
                    <tr>
                      <td><strong>#{{ a.order.id }}</strong><small class="muted"> · {{ date(a.order.createdAt) }}</small></td>
                      <td>{{ a.email }}</td>
                      <td>{{ a.order.total | currency: 'INR' : 'symbol' : '1.0-0' }}</td>
                      <td><span class="pill" [attr.data-status]="a.order.status">{{ label(a.order.status) }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="muted small admin-none">No orders yet.</p>
          }
        </section>

        <section class="card-panel">
          <div class="row between">
            <h2>Inventory alerts</h2>
            <span class="muted small">Stock ≤ 4</span>
          </div>
          @if (stats().lowStock.length) {
            <ul class="low-stock-list">
              @for (p of stats().lowStock; track p.id) {
                <li>
                  <div>
                    <strong>{{ p.name }}</strong>
                    <small class="muted">{{ p.variantLabel || 'One size' }} · {{ p.sku || 'No SKU' }}</small>
                  </div>
                  <span class="stock-badge" [class.out]="p.stock <= 0" [class.low]="p.stock > 0">{{ p.stock <= 0 ? 'Sold out' : p.stock + ' left' }}</span>
                </li>
              }
            </ul>
          } @else {
            <p class="muted small admin-none">Every SKU is comfortably stocked.</p>
          }
        </section>
      </div>

      <!-- Categories -->
      <section class="card-panel">
        <div class="row between wrap gap">
          <div>
            <h2>Categories</h2>
            <p class="muted small">Categories power storefront navigation and filters.</p>
          </div>
          <form class="category-add" (submit)="addCategory($event)">
            <label class="sr-only" for="new-category">New category name</label>
            <input id="new-category" type="text" placeholder="New category name" [value]="categoryName()" (input)="onCategoryInput($event)" />
            <button type="submit" class="btn btn-sm" [disabled]="addingCategory() || !categoryName().trim()">
              <app-icon name="plus" [size]="15" /> {{ addingCategory() ? 'Adding…' : 'Add category' }}
            </button>
          </form>
        </div>
        <div class="category-pills">
          @for (cat of categories(); track cat.id) {
            <span class="category-pill">
              <strong>{{ cat.name }}</strong>
              <small>{{ countIn(cat.id) }} SKUs</small>
            </span>
          }
        </div>
      </section>
    </div>

    <app-confirm-dialog
      [open]="deleteTarget() !== null"
      title="Delete this product?"
      [message]="'“' + (deleteTarget()?.name ?? '') + '” will be permanently removed from the catalogue.'"
      confirmLabel="Delete"
      cancelLabel="Keep it"
      [danger]="true"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)" />
  `
})
export class Admin {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private toasts = inject(Toasts);
  private seo = inject(Seo);
  catalog = inject(Catalog);

  products = signal<RawProduct[]>([]);
  orders = signal<AdminOrder[]>([]);
  loadingProducts = signal(true);
  loadingOrders = signal(true);
  loading = computed(() => this.loadingProducts() || this.loadingOrders());
  error = signal('');

  categories = computed(() => this.catalog.categories());

  search = signal('');
  page = signal(1);

  showForm = signal(false);
  editingId = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');
  deleteTarget = signal<RawProduct | null>(null);

  categoryName = signal('');
  addingCategory = signal(false);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(160)]],
    categoryId: [null as number | null],
    price: [null as number | null, [Validators.required, Validators.min(1)]],
    compareAtPrice: [null as number | null],
    stock: [null as number | null, [Validators.required, Validators.min(0)]],
    sku: [''],
    origin: [''],
    variantLabel: [''],
    variantGroup: [''],
    imageUrl: [''],
    images: [''],
    description: [''],
    story: [''],
    featured: [false]
  });

  filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.products();
    return this.products().filter(p =>
      p.name.toLowerCase().includes(term) ||
      (p.sku ?? '').toLowerCase().includes(term) ||
      (p.origin ?? '').toLowerCase().includes(term) ||
      (p.category?.name ?? '').toLowerCase().includes(term)
    );
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  currentPage = computed(() => Math.min(this.page(), this.totalPages()));
  pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));
  paged = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });

  stats = computed(() => {
    const products = this.products();
    const orders = this.orders().map(a => a.order);
    const paidStatuses = new Set(['PAID', 'SHIPPED', 'DELIVERED']);
    const paid = orders.filter(o => paidStatuses.has(o.status));
    const lowStock = products.filter(p => p.stock > 0 && p.stock <= 4).sort((a, b) => a.stock - b.stock);
    return {
      revenue: paid.reduce((sum, o) => sum + Number(o.total), 0),
      paidOrders: paid.length,
      totalOrders: orders.length,
      pendingOrders: orders.filter(o => o.status === 'PENDING_PAYMENT').length,
      cancelledOrders: orders.filter(o => o.status === 'CANCELLED').length,
      productCount: products.length,
      styleCount: new Set(products.map(p => p.variantGroup || `id-${p.id}`)).size,
      lowStock: lowStock.slice(0, 6),
      outOfStock: products.filter(p => p.stock <= 0).length,
      inStock: products.filter(p => p.stock > 4).length
    };
  });

  categoryStats = computed(() => {
    const total = Math.max(1, this.products().length);
    return this.categories().map(cat => {
      const items = this.products().filter(p => p.category?.id === cat.id);
      return {
        id: cat.id,
        name: cat.name,
        count: items.length,
        styles: new Set(items.map(p => p.variantGroup || `id-${p.id}`)).size,
        share: Math.round((items.length / total) * 100)
      };
    }).sort((a, b) => b.count - a.count);
  });

  statusStats = computed(() => {
    const orders = this.orders().map(a => a.order);
    return ['PENDING_PAYMENT', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(status => {
      const matching = orders.filter(o => o.status === status);
      return {
        status,
        label: orderStatusLabel(status),
        count: matching.length,
        amount: matching.reduce((sum, o) => sum + Number(o.total), 0)
      };
    });
  });

  recentOrders = computed(() =>
    [...this.orders()]
      .sort((a, b) => new Date(b.order.createdAt).getTime() - new Date(a.order.createdAt).getTime())
      .slice(0, 5)
  );

  constructor() {
    this.seo.set('Studio Console', 'Manage products, categories and orders at NAMMAANGADI.');
    this.reload();
  }

  reload() {
    this.loadProducts();
    this.loadOrders();
    this.catalog.loadCategories();
  }

  private loadProducts() {
    this.loadingProducts.set(true);
    this.error.set('');
    this.http.get<RawProduct[]>('/api/products').subscribe({
      next: list => {
        this.products.set(list);
        this.loadingProducts.set(false);
      },
      error: err => {
        this.loadingProducts.set(false);
        this.error.set(errorMessage(err, 'Could not load products.'));
      }
    });
  }

  private loadOrders() {
    this.loadingOrders.set(true);
    this.http.get<AdminOrder[]>('/api/admin/orders').subscribe({
      next: list => {
        this.orders.set(list);
        this.loadingOrders.set(false);
      },
      error: () => {
        this.orders.set([]);
        this.loadingOrders.set(false);
      }
    });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  goToPage(n: number) {
    this.page.set(Math.min(this.totalPages(), Math.max(1, n)));
  }

  countIn(categoryId: number): number {
    return this.products().filter(p => p.category?.id === categoryId).length;
  }

  date(value: string): string {
    return formatDate(value);
  }

  label(status: string): string {
    return orderStatusLabel(status);
  }

  invalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({
      name: '', categoryId: null, price: null, compareAtPrice: null, stock: null,
      sku: '', origin: '', variantLabel: '', variantGroup: '', imageUrl: '', images: '',
      description: '', story: '', featured: false
    });
    this.showForm.set(true);
  }

  openEdit(p: RawProduct) {
    this.editingId.set(p.id);
    this.formError.set('');
    this.form.reset({
      name: p.name,
      categoryId: p.category?.id ?? null,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      stock: p.stock,
      sku: p.sku ?? '',
      origin: p.origin ?? '',
      variantLabel: p.variantLabel ?? '',
      variantGroup: p.variantGroup ?? '',
      imageUrl: p.imageUrl ?? '',
      images: p.images ?? '',
      description: p.description ?? '',
      story: p.story ?? '',
      featured: !!p.featured
    });
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
    this.editingId.set(null);
    this.formError.set('');
  }

  save() {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please check the highlighted fields.');
      return;
    }
    const v = this.form.getRawValue();
    const text = (value: string | null | undefined) => {
      const trimmed = (value ?? '').trim();
      return trimmed ? trimmed : null;
    };
    const body = {
      name: (v.name ?? '').trim(),
      description: text(v.description),
      story: text(v.story),
      price: v.price,
      compareAtPrice: v.compareAtPrice && v.compareAtPrice > 0 ? v.compareAtPrice : null,
      stock: v.stock,
      sku: text(v.sku),
      origin: text(v.origin),
      variantLabel: text(v.variantLabel),
      unit: text(v.variantLabel),
      variantGroup: text(v.variantGroup),
      imageUrl: text(v.imageUrl),
      images: text(v.images),
      imageAlt: text(v.name),
      featured: !!v.featured,
      category: v.categoryId ? { id: v.categoryId } : null
    };

    this.saving.set(true);
    this.formError.set('');
    const id = this.editingId();
    const request = id
      ? this.http.put<RawProduct>(`/api/products/${id}`, body)
      : this.http.post<RawProduct>('/api/products', body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toasts.show(id ? 'Product updated.' : 'Product created.');
        this.closeForm();
        this.loadProducts();
        this.catalog.loadCategories();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err, 'Could not save this product. Check the details and try again.'));
      }
    });
  }

  confirmDelete() {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleteTarget.set(null);
    this.http.delete(`/api/products/${target.id}`).subscribe({
      next: () => {
        this.toasts.show(`${target.name} deleted.`);
        this.loadProducts();
      },
      error: err => this.toasts.show(errorMessage(err, 'This product is referenced by orders or carts and cannot be deleted.'))
    });
  }

  onCategoryInput(event: Event) {
    this.categoryName.set((event.target as HTMLInputElement).value);
  }

  addCategory(event?: Event) {
    event?.preventDefault();
    const name = this.categoryName().trim();
    if (!name || this.addingCategory()) return;
    this.addingCategory.set(true);
    this.http.post<Category>('/api/categories', { name }).subscribe({
      next: () => {
        this.addingCategory.set(false);
        this.categoryName.set('');
        this.toasts.show('Category added.');
        this.catalog.loadCategories();
      },
      error: err => {
        this.addingCategory.set(false);
        this.toasts.show(errorMessage(err, 'Could not add that category. It may already exist.'));
      }
    });
  }
}
