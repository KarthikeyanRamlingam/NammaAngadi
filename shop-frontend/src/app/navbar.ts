import { Component, ElementRef, OnDestroy, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from './auth.service';
import { CartStore } from './cart.store';
import { Catalog } from './catalog.service';
import { Icon } from './icon';
import { ProductCard } from './models';
import { PriceDisplay } from './ui';
import { WishlistStore } from './wishlist.store';
import { productLink } from './format';

interface MegaLink {
  label: string;
  link: (string | number)[];
  query?: Record<string, string>;
}
interface MegaColumn {
  title: string;
  links: MegaLink[];
}
interface MegaFeature {
  image: string;
  eyebrow: string;
  title: string;
  link: (string | number)[];
  query?: Record<string, string>;
}
interface NavItem {
  label: string;
  key?: string;
  link?: (string | number)[];
  query?: Record<string, string>;
  columns?: MegaColumn[];
  feature?: MegaFeature;
}

const SHOP = '/shop';
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Women',
    key: 'women',
    columns: [
      {
        title: 'Shop by category',
        links: [
          { label: "Women's Ethnic", link: [SHOP], query: { category: 'womens-ethnic' } },
          { label: "Women's Western", link: [SHOP], query: { category: 'womens-western' } },
          { label: 'Jewellery', link: [SHOP], query: { category: 'jewellery' } }
        ]
      },
      {
        title: 'Trending now',
        links: [
          { label: 'Sarees', link: [SHOP], query: { q: 'saree' } },
          { label: 'Kurta sets', link: [SHOP], query: { q: 'kurta' } },
          { label: 'Dresses', link: [SHOP], query: { q: 'dress' } },
          { label: 'Trousers', link: [SHOP], query: { q: 'trousers' } }
        ]
      }
    ],
    feature: {
      image: img('photo-1572804013309-59a88b7e92f1'),
      eyebrow: 'The Festive Edit',
      title: 'Sarees & Anarkalis',
      link: [SHOP],
      query: { category: 'womens-ethnic' }
    }
  },
  {
    label: 'Men',
    key: 'men',
    columns: [
      {
        title: 'Shop by category',
        links: [
          { label: "Men's Casual", link: [SHOP], query: { category: 'mens-casual' } },
          { label: "Men's Formal", link: [SHOP], query: { category: 'mens-formal' } },
          { label: 'Footwear', link: [SHOP], query: { category: 'footwear' } }
        ]
      },
      {
        title: 'Trending now',
        links: [
          { label: 'Oversized tees', link: [SHOP], query: { q: 'oversized' } },
          { label: 'Denim shirts', link: [SHOP], query: { q: 'denim' } },
          { label: 'Suits & blazers', link: [SHOP], query: { q: 'suit' } },
          { label: 'Sneakers', link: [SHOP], query: { q: 'sneaker' } }
        ]
      }
    ],
    feature: {
      image: img('photo-1594938298603-c8148c4dae35'),
      eyebrow: 'Tailoring, reimagined',
      title: "Men's Formal Edit",
      link: [SHOP],
      query: { category: 'mens-formal' }
    }
  },
  { label: 'Footwear', link: [SHOP], query: { category: 'footwear' } },
  { label: 'Accessories', link: [SHOP], query: { category: 'accessories' } },
  { label: 'Beauty', link: [SHOP], query: { category: 'beauty' } },
  { label: 'Jewellery', link: [SHOP], query: { category: 'jewellery' } },
  { label: 'New In', link: [SHOP], query: { sort: 'newest' } }
];

const POPULAR_SEARCHES = ['Sarees', 'Sneakers', 'Dresses', 'Shirts', 'Jewellery'];

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, Icon, PriceDisplay],
  host: { '(document:keydown.escape)': 'onEscape()', '(document:click)': 'closeMega()' },
  template: `
    <div class="announce">
      <div class="container announce-row">
        <span><app-icon name="truck" [size]="14" /> Free delivery on orders above ₹999</span>
        <span class="announce-mid">Curated labels · Sizes S–XXL · Secure payments</span>
        <span class="announce-end">New season · The Festive Edit is here</span>
      </div>
    </div>

    <header class="site-header">
      <div class="container header-main">
        <button type="button" class="icon-btn mobile-only" aria-label="Open menu" (click)="menuOpen.set(true)">
          <app-icon name="menu" [size]="22" />
        </button>

        <a routerLink="/" class="brand" aria-label="NAMMAANGADI — home">
          <span class="brand-word">NAMMA<span>ANGADI</span></span>
          <small>Contemporary Indian Fashion</small>
        </a>

        <nav class="primary-nav" aria-label="Main navigation">
          @for (item of navItems; track item.label) {
            @if (item.key) {
              <div class="nav-item" (pointerenter)="onNavEnter(item.key, $event)" (pointerleave)="onNavLeave($event)">
                <button type="button" class="nav-link" [class.active]="openMega() === item.key"
                        [attr.aria-expanded]="openMega() === item.key" aria-haspopup="true"
                        (click)="toggleMega(item.key, $event)">
                  {{ item.label }} <app-icon name="chevron-down" [size]="13" />
                </button>
                @if (openMega() === item.key) {
                  <div class="mega" role="region" [attr.aria-label]="item.label + ' menu'">
                    <div class="container mega-grid">
                      <div class="mega-cols">
                        @for (col of item.columns; track col.title) {
                          <div class="mega-col">
                            <span class="mega-title">{{ col.title }}</span>
                            @for (l of col.links; track l.label) {
                              <a class="mega-link" [routerLink]="l.link" [queryParams]="l.query" (click)="closeMega()">{{ l.label }}</a>
                            }
                          </div>
                        }
                      </div>
                      @if (item.feature; as f) {
                        <a class="mega-feature" [routerLink]="f.link" [queryParams]="f.query" (click)="closeMega()">
                          <img [src]="f.image" [alt]="f.title" loading="lazy" />
                          <span class="mega-feature-copy">
                            <small>{{ f.eyebrow }}</small>
                            <strong>{{ f.title }}</strong>
                            <span>Discover <app-icon name="arrow-right" [size]="13" /></span>
                          </span>
                        </a>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <a class="nav-link" [routerLink]="item.link" [queryParams]="item.query" (click)="closeMega()">{{ item.label }}</a>
            }
          }
        </nav>

        <div class="header-actions">
          <button type="button" class="action-link" [class.active]="searchOpen()" aria-label="Search products"
                  [attr.aria-expanded]="searchOpen()" (click)="toggleSearch()">
            <app-icon name="search" [size]="20" /><span class="action-label">Search</span>
          </button>
          <a class="action-link" [routerLink]="auth.loggedIn() ? '/account' : '/login'"
             [attr.aria-label]="auth.loggedIn() ? 'My account' : 'Sign in'">
            <app-icon name="user" [size]="20" /><span class="action-label">{{ auth.loggedIn() ? 'Profile' : 'Sign in' }}</span>
          </a>
          <a class="action-link" routerLink="/wishlist" aria-label="Wishlist">
            <app-icon name="heart" [size]="20" /><span class="action-label">Wishlist</span>
            @if (wishlist.items().length) {
              <span class="count-badge">{{ wishlist.items().length }}</span>
            }
          </a>
          <button type="button" class="action-link" aria-label="Open shopping bag" (click)="cart.openDrawer()">
            <app-icon name="bag" [size]="20" /><span class="action-label">Bag</span>
            @if (cart.count()) {
              <span class="count-badge">{{ cart.count() }}</span>
            }
          </button>
        </div>
      </div>

      @if (searchOpen()) {
        <div class="search-panel">
          <div class="container">
            <form class="search-form" role="search" (submit)="submitSearch($event)">
              <app-icon name="search" [size]="20" />
              <input #searchInput type="search" autocomplete="off" placeholder="Search for styles, fabrics, brands…"
                     aria-label="Search products" [value]="searchTerm()" (input)="onSearchInput($event)" />
              <button type="button" class="icon-btn" aria-label="Close search" (click)="closeSearch()">
                <app-icon name="close" [size]="20" />
              </button>
            </form>

            @if (searching()) {
              <p class="search-hint">Searching the collection…</p>
            }
            @if (suggestions().length) {
              <ul class="suggestions">
                @for (item of suggestions(); track item.id) {
                  <li>
                    <a [routerLink]="productLink(item)" (click)="closeSearch()">
                      @if (item.imageUrl) { <img [src]="item.imageUrl" [alt]="item.name" /> }
                      <span class="suggestion-copy">
                        <strong>{{ item.name }}</strong>
                        <small>{{ item.origin }} · {{ item.category }}</small>
                      </span>
                      <app-price [price]="item.price" [compareAt]="item.compareAtPrice" size="sm" />
                    </a>
                  </li>
                }
              </ul>
              <button type="button" class="link-btn" (click)="viewAll()">View all results for “{{ searchTerm() }}”</button>
            } @else if (!searching() && searchTerm().trim().length > 1) {
              <p class="search-hint">No matches yet — press Enter to search the whole collection.</p>
            }

            <div class="search-popular">
              <span>Popular:</span>
              @for (term of popular; track term) {
                <button type="button" (click)="goToSearch(term)">{{ term }}</button>
              }
            </div>
          </div>
        </div>
        <button type="button" class="search-backdrop" aria-label="Close search" (click)="closeSearch()"></button>
      }
    </header>

    @if (menuOpen()) {
      <div class="overlay" (click)="menuOpen.set(false)"></div>
      <aside class="mobile-nav" role="dialog" aria-modal="true" aria-label="Mobile navigation">
        <div class="mobile-nav-head">
          <span class="brand-word">NAMMA<span>ANGADI</span></span>
          <button type="button" class="icon-btn" aria-label="Close menu" (click)="menuOpen.set(false)">
            <app-icon name="close" [size]="22" />
          </button>
        </div>
        <nav class="mobile-nav-body">
          <span class="mobile-nav-label">Shop</span>
          <a routerLink="/shop" (click)="menuOpen.set(false)">All fashion <app-icon name="arrow-right" [size]="15" /></a>
          @for (cat of catalog.categories(); track cat.id) {
            <a routerLink="/shop" [queryParams]="{ category: cat.slug }" (click)="menuOpen.set(false)">
              {{ cat.name }} <app-icon name="arrow-right" [size]="15" />
            </a>
          }
          <a routerLink="/shop" [queryParams]="{ sort: 'newest' }" (click)="menuOpen.set(false)">
            New arrivals <app-icon name="arrow-right" [size]="15" />
          </a>

          <span class="mobile-nav-label">Account</span>
          @if (auth.loggedIn()) {
            <a routerLink="/account" (click)="menuOpen.set(false)">My account</a>
            <a routerLink="/orders" (click)="menuOpen.set(false)">My orders</a>
            <a routerLink="/wishlist" (click)="menuOpen.set(false)">Wishlist ({{ wishlist.items().length }})</a>
            <a routerLink="/cart" (click)="menuOpen.set(false)">Shopping bag ({{ cart.count() }})</a>
            @if (auth.isAdmin()) {
              <a routerLink="/admin" (click)="menuOpen.set(false)">Studio console</a>
            }
            <button type="button" class="mobile-signout" (click)="logout()">Sign out</button>
          } @else {
            <a routerLink="/login" (click)="menuOpen.set(false)">Sign in</a>
            <a routerLink="/login" [queryParams]="{ mode: 'register' }" (click)="menuOpen.set(false)">Create account</a>
            <a routerLink="/wishlist" (click)="menuOpen.set(false)">Wishlist</a>
            <a routerLink="/cart" (click)="menuOpen.set(false)">Shopping bag</a>
          }
        </nav>
      </aside>
    }
  `
})
export class Navbar implements OnDestroy {
  auth = inject(AuthService);
  cart = inject(CartStore);
  wishlist = inject(WishlistStore);
  catalog = inject(Catalog);
  private router = inject(Router);

  navItems = NAV_ITEMS;
  popular = POPULAR_SEARCHES;

  openMega = signal<string | null>(null);
  searchOpen = signal(false);
  menuOpen = signal(false);
  searchTerm = signal('');
  suggestions = signal<ProductCard[]>([]);
  searching = signal(false);

  private searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private searchTimer = 0;
  private searchSub?: Subscription;
  private hoverOpenedAt = 0;

  constructor() {
    effect(() => {
      document.body.classList.toggle('lock', this.menuOpen());
    });
    this.router.events.pipe(filter(event => event instanceof NavigationStart), takeUntilDestroyed())
      .subscribe(() => {
        this.menuOpen.set(false);
        this.openMega.set(null);
        this.searchOpen.set(false);
      });
  }

  onNavEnter(key: string, event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    if (this.openMega() !== key) this.hoverOpenedAt = Date.now();
    this.openMega.set(key);
  }

  onNavLeave(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    this.closeMega();
  }

  toggleMega(key: string, event: Event) {
    event.stopPropagation();
    const openedByHover = this.openMega() === key && Date.now() - this.hoverOpenedAt < 400;
    this.openMega.set(openedByHover || this.openMega() !== key ? key : null);
    this.hoverOpenedAt = 0;
  }

  closeMega() {
    this.openMega.set(null);
  }

  onEscape() {
    this.openMega.set(null);
    this.menuOpen.set(false);
    this.searchOpen.set(false);
  }

  toggleSearch() {
    if (this.searchOpen()) {
      this.closeSearch();
      return;
    }
    this.searchOpen.set(true);
    this.openMega.set(null);
    setTimeout(() => this.searchInput()?.nativeElement.focus(), 0);
  }

  closeSearch() {
    this.searchOpen.set(false);
    this.suggestions.set([]);
    this.searching.set(false);
    this.searchTerm.set('');
    clearTimeout(this.searchTimer);
    this.searchSub?.unsubscribe();
  }

  onSearchInput(event: Event) {
    const term = (event.target as HTMLInputElement).value;
    this.searchTerm.set(term);
    clearTimeout(this.searchTimer);
    this.searchSub?.unsubscribe();
    const trimmed = term.trim();
    if (trimmed.length < 2) {
      this.suggestions.set([]);
      this.searching.set(false);
      return;
    }
    this.searching.set(true);
    this.searchTimer = window.setTimeout(() => this.runSearch(trimmed), 220);
  }

  private runSearch(term: string) {
    this.searchSub = this.catalog.list({ q: term }).subscribe({
      next: list => {
        if (this.searchTerm().trim() !== term) return;
        this.suggestions.set(list.slice(0, 5));
        this.searching.set(false);
      },
      error: () => {
        this.suggestions.set([]);
        this.searching.set(false);
      }
    });
  }

  submitSearch(event: Event) {
    event.preventDefault();
    this.viewAll();
  }

  viewAll() {
    const term = this.searchTerm().trim();
    this.closeSearch();
    this.router.navigate(['/shop'], { queryParams: term ? { q: term } : {} });
  }

  goToSearch(term: string) {
    this.closeSearch();
    this.router.navigate(['/shop'], { queryParams: { q: term } });
  }

  logout() {
    this.auth.logout();
    this.cart.clearPromo();
    this.cart.refresh();
    this.wishlist.refresh();
    this.menuOpen.set(false);
    this.router.navigate(['/']);
  }

  protected readonly productLink = productLink;

  ngOnDestroy() {
    clearTimeout(this.searchTimer);
    this.searchSub?.unsubscribe();
    document.body.classList.remove('lock');
  }
}
