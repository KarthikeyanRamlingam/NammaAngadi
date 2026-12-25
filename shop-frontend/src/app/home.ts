import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from './auth.service';
import { Catalog } from './catalog.service';
import { Icon } from './icon';
import { ProductCard } from './models';
import { ProductCardComponent } from './product-card';
import { Seo } from './seo';
import { SkeletonGrid } from './ui';

const img = (id: string, w = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const CATEGORY_META: Record<string, { image: string; tagline: string }> = {
  'womens-ethnic': { image: img('photo-1610030469983-98e550d6193c', 800), tagline: 'Sarees, kurta sets & more' },
  'womens-western': { image: img('photo-1572804013309-59a88b7e92f1', 800), tagline: 'Dresses, denim & co-ords' },
  'mens-casual': { image: img('photo-1591047139829-d91aecb6caea', 800), tagline: 'Tees, shirts & denim' },
  'mens-formal': { image: img('photo-1594938298603-c8148c4dae35', 800), tagline: 'Suits, blazers & formals' },
  'footwear': { image: img('photo-1542291026-7eec264c27ff', 800), tagline: 'Sneakers, heels & loafers' },
  'accessories': { image: img('photo-1590874103328-eac38a683ce7', 800), tagline: 'Bags, watches & eyewear' },
  'beauty': { image: img('photo-1594035910387-fea47794261f', 800), tagline: 'Fragrance, skincare & makeup' },
  'jewellery': { image: img('photo-1617038260897-41a1f14a8ca0', 800), tagline: 'Earrings, rings & necklaces' }
};

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, ProductCardComponent, SkeletonGrid],
  template: `
    <!-- Editorial hero -->
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow reveal">Autumn / Winter 2026 — The New Edit</span>
          <h1>Quiet luxury,<br /><em>made for every day.</em></h1>
          <p class="lede">
            Contemporary silhouettes, handcrafted ethnic wear and labels we love — curated for the way you live now.
          </p>
          <div class="hero-actions">
            <a class="btn btn-lg" routerLink="/shop">Shop new arrivals <app-icon name="arrow-right" [size]="16" /></a>
            <a class="btn btn-outline btn-lg" routerLink="/shop" [queryParams]="{ category: 'womens-ethnic' }">Explore the festive edit</a>
          </div>
          <div class="hero-notes">
            <span>Free delivery over ₹999</span>
            <span>Curated labels</span>
            <span>Secure checkout</span>
          </div>
        </div>

        <div class="hero-visual">
          <figure class="hero-main">
            <img [src]="heroImage" alt="A considered wardrobe of neutral-toned clothing on a rail" width="900" height="1100" fetchpriority="high" />
          </figure>
          <a class="hero-card" routerLink="/shop" [queryParams]="{ category: 'womens-ethnic' }">
            <span class="eyebrow">The Festive Edit</span>
            <strong>Sarees &amp; Anarkalis</strong>
            <span class="hero-card-link">Discover the edit <app-icon name="arrow-right" [size]="14" /></span>
          </a>
        </div>
      </div>
    </section>

    <!-- Services strip -->
    <section class="services-section" id="services">
      <div class="container services-grid">
        <article class="service">
          <app-icon name="truck" [size]="22" />
          <div><strong>Free delivery above ₹999</strong><span>Flat ₹79 on smaller orders, across India</span></div>
        </article>
        <article class="service">
          <app-icon name="shield" [size]="22" />
          <div><strong>Secure payments</strong><span>Encrypted checkout powered by Razorpay</span></div>
        </article>
        <article class="service">
          <app-icon name="sparkle" [size]="22" />
          <div><strong>Curated labels</strong><span>Small-batch styles, chosen piece by piece</span></div>
        </article>
        <article class="service">
          <app-icon name="refresh" [size]="22" />
          <div><strong>Sizes for everyone</strong><span>Apparel S–XXL · Footwear UK 3–10</span></div>
        </article>
      </div>
    </section>

    <!-- Shop by category -->
    <section class="section" id="categories" aria-labelledby="categories-title">
      <div class="section-head">
        <div>
          <span class="eyebrow">Shop by category</span>
          <h2 id="categories-title">Find your next favourite</h2>
        </div>
        <a class="link-arrow" routerLink="/shop">View all fashion <app-icon name="arrow-right" [size]="15" /></a>
      </div>

      @if (categories().length) {
        <div class="category-grid">
          @for (cat of categories(); track cat.id) {
            <a class="category-tile" routerLink="/shop" [queryParams]="{ category: cat.slug }">
              <img [src]="cat.image" [alt]="cat.name" loading="lazy" width="400" height="520" />
              <div class="category-tile-copy">
                <span>{{ cat.tagline }}</span>
                <strong>{{ cat.name }}</strong>
                <em>Explore <app-icon name="arrow-right" [size]="13" /></em>
              </div>
            </a>
          }
        </div>
      } @else if (!catalog.categoriesLoaded()) {
        <div class="category-grid" aria-hidden="true">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="skel category-skel"></div>
          }
        </div>
      }
    </section>

    <!-- New arrivals -->
    <section class="section" aria-labelledby="new-title">
      <div class="section-head">
        <div>
          <span class="eyebrow">Fresh off the rack</span>
          <h2 id="new-title">New arrivals</h2>
        </div>
        <a class="link-arrow" routerLink="/shop" [queryParams]="{ sort: 'newest' }">Shop all new in <app-icon name="arrow-right" [size]="15" /></a>
      </div>

      @if (loading() && !loaded()) {
        <app-skeleton-grid [count]="4" />
      } @else if (error() && !loaded()) {
        <div class="error-state">
          <p>We couldn't load the collection right now. Please try again.</p>
          <button type="button" class="btn" (click)="load()">Try again</button>
        </div>
      } @else if (newArrivals().length) {
        <div class="product-grid">
          @for (p of newArrivals(); track p.id) {
            <app-product-card [p]="p" tag="New" />
          }
        </div>
      }
    </section>

    <!-- Editorial promo banners -->
    <section class="section promo-grid" aria-label="Featured edits">
      <a class="promo-card" routerLink="/shop" [queryParams]="{ category: 'womens-ethnic' }">
        <img [src]="promoWomen" alt="Woman in a festive silk saree" loading="lazy" />
        <div class="promo-copy">
          <span class="eyebrow">The Festive Edit</span>
          <h2>Sarees, anarkalis &amp; celebration-ready sparkle</h2>
          <span class="btn btn-light">Shop women's ethnic <app-icon name="arrow-right" [size]="15" /></span>
        </div>
      </a>
      <a class="promo-card" routerLink="/shop" [queryParams]="{ category: 'mens-formal' }">
        <img [src]="promoMen" alt="Man wearing a tailored formal shirt" loading="lazy" />
        <div class="promo-copy">
          <span class="eyebrow">The Tailoring Room</span>
          <h2>Sharp suits, crisp shirts &amp; modern formals</h2>
          <span class="btn btn-light">Shop men's formal <app-icon name="arrow-right" [size]="15" /></span>
        </div>
      </a>
    </section>

    <!-- Featured products -->
    <section class="section" aria-labelledby="featured-title">
      <div class="section-head">
        <div>
          <span class="eyebrow">Handpicked for you</span>
          <h2 id="featured-title">Trending now</h2>
        </div>
        <a class="link-arrow" routerLink="/shop">Shop bestsellers <app-icon name="arrow-right" [size]="15" /></a>
      </div>

      @if (loading() && !loaded()) {
        <app-skeleton-grid [count]="4" />
      } @else if (featured().length) {
        <div class="product-grid">
          @for (p of featured(); track p.id) {
            <app-product-card [p]="p" />
          }
        </div>
      }
    </section>

    <!-- Brand story -->
    <section class="section story-section" id="story" aria-labelledby="story-title">
      <div class="story-grid">
        <figure class="story-visual">
          <img [src]="storyImage" alt="Inside the NammaAngadi wardrobe studio" loading="lazy" />
          <figcaption>Style file · Bengaluru</figcaption>
        </figure>
        <div class="story-copy">
          <span class="eyebrow">The NammaAngadi story</span>
          <h2 id="story-title">A wardrobe built on craft, not clutter.</h2>
          <p>
            NammaAngadi began with a simple belief: getting dressed should feel personal. We bring together
            contemporary westernwear and India's living textile traditions — woven, embroidered and finished by
            people who care about the details.
          </p>
          <p>
            Every style is chosen in small batches, photographed as it is, and sized for real life. No endless
            scroll of noise — just pieces worth keeping.
          </p>
          <ul class="story-points">
            <li><span>01</span><div><strong>Handpicked</strong><p>Every label and silhouette is reviewed by our studio team.</p></div></li>
            <li><span>02</span><div><strong>Craft first</strong><p>From Banarasi zari to Lucknowi chikankari, we celebrate the maker.</p></div></li>
            <li><span>03</span><div><strong>Made to last</strong><p>Quality fabrics and finishes that feel as good as they look.</p></div></li>
          </ul>
          <a class="btn" routerLink="/shop">Explore the collection <app-icon name="arrow-right" [size]="15" /></a>
        </div>
      </div>
    </section>

    <!-- Account band (replaces unsupported newsletter) -->
    <section class="section cta-band">
      <div class="container cta-band-inner">
        <div>
          <span class="eyebrow">The NammaAngadi Club</span>
          <h2>{{ auth.loggedIn() ? 'Your wardrobe, saved.' : 'A wardrobe that remembers you.' }}</h2>
          <p>
            @if (auth.loggedIn()) {
              Your wishlist, addresses and order history are synced to your account.
            } @else {
              Create an account to sync your wishlist, save delivery addresses and check out faster.
            }
          </p>
        </div>
        <div class="cta-band-actions">
          @if (auth.loggedIn()) {
            <a class="btn btn-light" routerLink="/account">My account</a>
            <a class="btn btn-outline-light" routerLink="/orders">My orders</a>
          } @else {
            <a class="btn btn-light" routerLink="/login" [queryParams]="{ mode: 'register' }">Create account</a>
            <a class="btn btn-outline-light" routerLink="/login">Sign in</a>
          }
        </div>
      </div>
    </section>
  `
})
export class Home {
  auth = inject(AuthService);
  catalog = inject(Catalog);
  private seo = inject(Seo);

  newArrivals = signal<ProductCard[]>([]);
  featured = signal<ProductCard[]>([]);
  loading = signal(true);
  loaded = signal(false);
  error = signal(false);

  heroImage = img('photo-1490481651871-ab68de25d43d', 1100);
  promoWomen = img('photo-1610030469983-98e550d6193c', 1200);
  promoMen = img('photo-1620012253295-c15cc3e65df4', 1200);
  storyImage = img('photo-1441984904996-e0b6ba687e04', 1100);

  categories = computed(() => this.catalog.categories().map(cat => {
    const meta = CATEGORY_META[cat.slug ?? ''];
    return {
      ...cat,
      image: meta?.image ?? img('photo-1445205170230-053b83016050', 800),
      tagline: meta?.tagline ?? 'Explore the collection'
    };
  }));

  constructor() {
    this.seo.set('NAMMAANGADI', 'Contemporary fashion, handcrafted ethnic wear and handpicked labels — delivered across India.');
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    forkJoin({
      fresh: this.catalog.list({ sort: 'newest' }),
      picks: this.catalog.list({ featured: true, sort: 'rating' })
    }).pipe(
      catchError(() => {
        this.error.set(true);
        this.loading.set(false);
        return of(null);
      })
    ).subscribe(result => {
      if (!result) return;
      this.newArrivals.set(result.fresh.slice(0, 8));
      this.featured.set(result.picks.slice(0, 8));
      this.loading.set(false);
      this.loaded.set(true);
    });
  }
}
