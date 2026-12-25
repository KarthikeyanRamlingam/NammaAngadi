import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Catalog } from './catalog.service';
import { Icon } from './icon';
import { ProductCard } from './models';
import { ProductCardComponent } from './product-card';
import { Seo } from './seo';
import { EmptyState, SkeletonGrid } from './ui';

interface PriceBand {
  value: string;
  label: string;
}

interface FilterPatch {
  category?: string;
  q?: string;
  price?: string;
  rating?: string;
  inStock?: boolean;
  sort?: string;
  page?: number;
}

const PAGE_SIZE = 12;
const PRICE_BANDS: PriceBand[] = [
  { value: '0-999', label: 'Under ₹999' },
  { value: '1000-2499', label: '₹1,000 – ₹2,499' },
  { value: '2500-4999', label: '₹2,500 – ₹4,999' },
  { value: '5000-', label: '₹5,000 & above' }
];
const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Customer rating' }
];

@Component({
  selector: 'app-products',
  imports: [Icon, ProductCardComponent, SkeletonGrid, EmptyState],
  host: { '(document:keydown.escape)': 'filtersOpen.set(false)' },
  template: `
    <div class="plp container">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/">Home</a><span aria-hidden="true">/</span>
        <a routerLink="/shop">Shop</a><span aria-hidden="true">/</span>
        <span aria-current="page">{{ heading() }}</span>
      </nav>

      <header class="plp-head">
        <span class="eyebrow">The collection</span>
        <h1>{{ heading() }}</h1>
        <p class="muted">{{ intro() }}</p>
      </header>

      <div class="plp-layout">
        @if (filtersOpen()) {
          <button type="button" class="overlay filters-overlay" aria-label="Close filters" (click)="filtersOpen.set(false)"></button>
        }

        <aside class="plp-filters" [class.open]="filtersOpen()" aria-label="Product filters">
          <div class="filters-head">
            <h2>Filters</h2>
            <button type="button" class="icon-btn filters-close" aria-label="Close filters" (click)="filtersOpen.set(false)">
              <app-icon name="close" [size]="20" />
            </button>
          </div>

          <form class="plp-search" role="search" (submit)="submitSearch($event)">
            <app-icon name="search" [size]="16" />
            <input type="search" placeholder="Search in collection" aria-label="Search in collection"
                   [value]="searchInput()" (input)="onSearchInput($event)" />
          </form>

          <div class="filter-group">
            <h3>Category</h3>
            <label class="filter-option">
              <input type="radio" name="category" [checked]="category() === ''" (change)="setCategory('')" />
              <span>All fashion</span>
            </label>
            @for (cat of categories(); track cat.id) {
              <label class="filter-option">
                <input type="radio" name="category" [checked]="category() === cat.slug" (change)="setCategory(cat.slug ?? '')" />
                <span>{{ cat.name }}</span>
              </label>
            }
          </div>

          <div class="filter-group">
            <h3>Price</h3>
            <label class="filter-option">
              <input type="radio" name="price" [checked]="priceBand() === ''" (change)="setPrice('')" />
              <span>Any price</span>
            </label>
            @for (band of priceBands; track band.value) {
              <label class="filter-option">
                <input type="radio" name="price" [checked]="priceBand() === band.value" (change)="setPrice(band.value)" />
                <span>{{ band.label }}</span>
              </label>
            }
          </div>

          <div class="filter-group">
            <h3>Customer rating</h3>
            <label class="filter-option">
              <input type="radio" name="rating" [checked]="rating() === ''" (change)="setRating('')" />
              <span>Any rating</span>
            </label>
            <label class="filter-option">
              <input type="radio" name="rating" [checked]="rating() === '4'" (change)="setRating('4')" />
              <span>4★ &amp; above</span>
            </label>
            <label class="filter-option">
              <input type="radio" name="rating" [checked]="rating() === '3'" (change)="setRating('3')" />
              <span>3★ &amp; above</span>
            </label>
          </div>

          <div class="filter-group">
            <h3>Availability</h3>
            <label class="filter-option">
              <input type="checkbox" [checked]="inStock()" (change)="setInStock($any($event.target).checked)" />
              <span>In stock only</span>
            </label>
          </div>

          @if (activeCount()) {
            <button type="button" class="btn btn-outline btn-block btn-sm" (click)="clearAll()">Clear all filters</button>
          }
        </aside>

        <section class="plp-results" aria-live="polite" aria-busy="{{ loading() }}">
          <div class="plp-bar">
            <div class="plp-bar-left">
              <button type="button" class="btn btn-outline btn-sm filters-toggle" (click)="filtersOpen.set(true)">
                <app-icon name="filter" [size]="15" /> Filters
                @if (activeCount()) { <span class="chip-count">{{ activeCount() }}</span> }
              </button>
              <span class="result-count">
                @if (!loading() && !error()) {
                  {{ total() }} {{ total() === 1 ? 'style' : 'styles' }}
                } @else {
                  Loading styles…
                }
              </span>
            </div>
            <div class="sort-box">
              <label for="sort">Sort by</label>
              <select id="sort" [value]="sort()" (change)="setSort($any($event.target).value)">
                @for (option of sorts; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            </div>
          </div>

          @if (activeChips().length) {
            <div class="chips">
              @for (chip of activeChips(); track chip.key) {
                <button type="button" class="chip" (click)="removeChip(chip.key)">
                  {{ chip.label }} <app-icon name="close" [size]="13" />
                  <span class="sr-only">Remove filter</span>
                </button>
              }
              <button type="button" class="link-btn" (click)="clearAll()">Clear all</button>
            </div>
          }

          @if (loading()) {
            <app-skeleton-grid [count]="9" />
          } @else if (error()) {
            <div class="error-state">
              <app-icon name="refresh" [size]="26" />
              <h2>We couldn't load these styles</h2>
              <p>Check your connection and try again.</p>
              <button type="button" class="btn" (click)="retry()">Try again</button>
            </div>
          } @else if (!products().length) {
            <app-empty-state
              icon="search"
              title="No styles match your filters"
              text="Try removing a filter or searching for something else — the collection is full of good things."
              actionLabel="Clear filters"
              (action)="clearAll()" />
          } @else {
            <div class="product-grid">
              @for (p of paged(); track p.id) {
                <app-product-card [p]="p" />
              }
            </div>

            @if (totalPages() > 1) {
              <nav class="pagination" aria-label="Pagination">
                <button type="button" class="page-btn" [disabled]="currentPage() === 1"
                        (click)="goToPage(currentPage() - 1)" aria-label="Previous page">
                  <app-icon name="chevron-left" [size]="16" />
                </button>
                @for (n of pageNumbers(); track n) {
                  <button type="button" class="page-btn" [class.active]="n === currentPage()"
                          [attr.aria-current]="n === currentPage() ? 'page' : null" (click)="goToPage(n)">{{ n }}</button>
                }
                <button type="button" class="page-btn" [disabled]="currentPage() === totalPages()"
                        (click)="goToPage(currentPage() + 1)" aria-label="Next page">
                  <app-icon name="chevron-right" [size]="16" />
                </button>
              </nav>
              <p class="page-note">Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ total() }} styles</p>
            }
          }
        </section>
      </div>
    </div>
  `
})
export class Products implements OnDestroy {
  private catalog = inject(Catalog);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private seo = inject(Seo);

  categories = this.catalog.categories;
  priceBands = PRICE_BANDS;
  sorts = SORTS;

  products = signal<ProductCard[]>([]);
  loading = signal(true);
  error = signal(false);
  filtersOpen = signal(false);

  category = signal('');
  q = signal('');
  searchInput = signal('');
  priceBand = signal('');
  rating = signal('');
  inStock = signal(false);
  sort = signal('featured');
  page = signal(1);

  private searchTimer = 0;
  private requestSeq = 0;

  heading = computed(() => {
    const term = this.q();
    if (term) return `Results for “${term}”`;
    const slug = this.category();
    const match = this.categories().find(cat => cat.slug === slug || cat.name === slug);
    return match ? match.name : 'All Fashion';
  });

  intro = computed(() => {
    if (this.q()) return 'Search results from across the NammaAngadi wardrobe.';
    if (this.category()) return 'Curated styles from this category — filter by price, rating or availability to refine.';
    return 'Discover contemporary silhouettes, handcrafted ethnic wear, footwear and accessories.';
  });

  total = computed(() => this.products().length);
  totalPages = computed(() => Math.max(1, Math.ceil(this.total() / PAGE_SIZE)));
  currentPage = computed(() => Math.min(this.page(), this.totalPages()));
  pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));
  rangeStart = computed(() => this.total() ? (this.currentPage() - 1) * PAGE_SIZE + 1 : 0);
  rangeEnd = computed(() => Math.min(this.currentPage() * PAGE_SIZE, this.total()));
  paged = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.products().slice(start, start + PAGE_SIZE);
  });

  activeCount = computed(() =>
    (this.category() ? 1 : 0) + (this.priceBand() ? 1 : 0) + (this.rating() ? 1 : 0) + (this.inStock() ? 1 : 0)
  );

  activeChips = computed(() => {
    const chips: { key: string; label: string }[] = [];
    if (this.category()) {
      const match = this.categories().find(cat => cat.slug === this.category());
      chips.push({ key: 'category', label: match?.name ?? this.category() });
    }
    if (this.q()) chips.push({ key: 'q', label: `“${this.q()}”` });
    if (this.priceBand()) {
      chips.push({ key: 'price', label: PRICE_BANDS.find(b => b.value === this.priceBand())?.label ?? this.priceBand() });
    }
    if (this.rating()) chips.push({ key: 'rating', label: `${this.rating()}★ & above` });
    if (this.inStock()) chips.push({ key: 'inStock', label: 'In stock only' });
    return chips;
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.category.set(params.get('category') ?? '');
      this.q.set((params.get('q') ?? '').trim());
      this.searchInput.set(this.q());
      this.priceBand.set(params.get('price') ?? '');
      this.rating.set(params.get('rating') ?? '');
      this.inStock.set(params.get('inStock') === '1');
      this.sort.set(params.get('sort') ?? 'featured');
      const parsed = Number(params.get('page'));
      this.page.set(Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1);
      this.load();
    });
  }

  load() {
    const seq = ++this.requestSeq;
    this.loading.set(true);
    this.error.set(false);
    const band = this.priceBand();
    let min: string | undefined;
    let max: string | undefined;
    if (band) {
      const [low, high] = band.split('-');
      min = low || undefined;
      max = high || undefined;
    }
    this.seo.set(`${this.heading()} · Shop`, 'Explore fashion, ethnic wear, footwear and accessories at NAMMAANGADI.');
    this.catalog.list({
      q: this.q() || undefined,
      category: this.category() || undefined,
      min,
      max,
      rating: this.rating() || undefined,
      sort: this.sort(),
      inStock: this.inStock()
    }).subscribe({
      next: list => {
        if (seq !== this.requestSeq) return;
        this.products.set(list);
        this.loading.set(false);
      },
      error: () => {
        if (seq !== this.requestSeq) return;
        this.products.set([]);
        this.loading.set(false);
        this.error.set(true);
      }
    });
  }

  retry() {
    this.load();
  }

  private applyFilters(patch: FilterPatch) {
    const next = {
      category: patch.category ?? this.category(),
      q: patch.q ?? this.q(),
      price: patch.price ?? this.priceBand(),
      rating: patch.rating ?? this.rating(),
      inStock: patch.inStock ?? this.inStock(),
      sort: patch.sort ?? this.sort(),
      page: patch.page ?? 1
    };
    const queryParams: Record<string, string | null> = {
      category: next.category || null,
      q: next.q || null,
      price: next.price || null,
      rating: next.rating || null,
      inStock: next.inStock ? '1' : null,
      sort: next.sort && next.sort !== 'featured' ? next.sort : null,
      page: next.page > 1 ? String(next.page) : null
    };
    this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
  }

  setCategory(slug: string) {
    this.filtersOpen.set(false);
    this.applyFilters({ category: slug });
  }

  setPrice(value: string) {
    this.applyFilters({ price: value });
  }

  setRating(value: string) {
    this.applyFilters({ rating: value });
  }

  setInStock(value: boolean) {
    this.applyFilters({ inStock: value });
  }

  setSort(value: string) {
    this.applyFilters({ sort: value });
  }

  removeChip(key: string) {
    if (key === 'category') this.applyFilters({ category: '' });
    else if (key === 'q') { this.searchInput.set(''); this.applyFilters({ q: '' }); }
    else if (key === 'price') this.applyFilters({ price: '' });
    else if (key === 'rating') this.applyFilters({ rating: '' });
    else if (key === 'inStock') this.applyFilters({ inStock: false });
  }

  clearAll() {
    clearTimeout(this.searchTimer);
    this.filtersOpen.set(false);
    this.router.navigate(['/shop'], { replaceUrl: true });
  }

  onSearchInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.applyFilters({ q: value.trim() }), 320);
  }

  submitSearch(event: Event) {
    event.preventDefault();
    clearTimeout(this.searchTimer);
    this.applyFilters({ q: this.searchInput().trim() });
  }

  goToPage(n: number) {
    const bounded = Math.min(this.totalPages(), Math.max(1, n));
    if (bounded === this.currentPage()) return;
    this.applyFilters({ page: bounded });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnDestroy() {
    clearTimeout(this.searchTimer);
  }
}
