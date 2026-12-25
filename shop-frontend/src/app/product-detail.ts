import { CurrencyPipe, Location } from '@angular/common';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Catalog } from './catalog.service';
import { CartStore } from './cart.store';
import { galleryOf, offPercent } from './format';
import { Icon } from './icon';
import { ProductCard, ProductDetail as ProductDetailModel } from './models';
import { ProductCardComponent } from './product-card';
import { Seo } from './seo';
import { Toasts } from './toast';
import { Breadcrumbs, Crumb, EmptyState, PriceDisplay, QuantitySelector, SkeletonGrid } from './ui';
import { WishlistStore } from './wishlist.store';

const EMPTY_PRODUCT: ProductCard = {
  id: 0, slug: null, name: '', variantLabel: null, variantGroup: null, description: null,
  story: null, price: 0, compareAtPrice: null, stock: 0, unit: null, imageUrl: null,
  images: null, imageAlt: null, category: null, categorySlug: null, categoryId: null,
  rating: null, reviewCount: 0, sku: null, origin: null, featured: false, fromPrice: null,
  variantCount: 0
};

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink, CurrencyPipe, Icon, PriceDisplay, QuantitySelector, Breadcrumbs,
    ProductCardComponent, EmptyState, SkeletonGrid
  ],
  template: `
    <div class="container pdp-page">
      @if (loading()) {
        <div class="pdp pdp-skeleton" aria-busy="true" aria-label="Loading product">
          <div class="skel skel-pdp-media"></div>
          <div class="pdp-skel-info">
            <div class="skel skel-line w-30"></div>
            <div class="skel skel-line h-32 w-80"></div>
            <div class="skel skel-line w-40"></div>
            <div class="skel skel-line w-90"></div>
            <div class="skel skel-line w-70"></div>
            <div class="skel skel-block"></div>
            <div class="skel skel-block"></div>
          </div>
        </div>
      } @else if (error()) {
        <div class="pdp-error">
          <app-empty-state
            icon="search"
            title="We couldn't find that style"
            [text]="error()"
            actionLabel="Back to the collection"
            [actionLink]="['/shop']" />
        </div>
      } @else if (data(); as d) {
        <app-breadcrumbs [items]="crumbs()" />

        <div class="pdp">
          <!-- Gallery -->
          <section class="pdp-gallery" aria-label="Product gallery">
            <figure class="gallery-main">
              @if (activeImage(); as src) {
                <img [src]="src" [alt]="d.product.imageAlt || d.product.name" width="900" height="1125" fetchpriority="high" />
              } @else {
                <span class="pdp-placeholder">NAMMAANGADI</span>
              }
              @if (discount(); as off) {
                <span class="badge badge-sale gallery-badge">{{ off }}% off</span>
              }
            </figure>

            @if (gallery().length > 1) {
              <div class="thumbs" role="group" aria-label="Product images">
                @for (src of gallery(); track src; let i = $index) {
                  <button type="button" [attr.aria-current]="activeImage() === src ? 'true' : null"
                          [attr.aria-label]="'View image ' + (i + 1)" (click)="activeImage.set(src)">
                    <img [src]="src" [alt]="''" loading="lazy" width="150" height="188" />
                  </button>
                }
              </div>
            }
          </section>

          <!-- Details -->
          <section class="pdp-info" aria-label="Product details">
            <div class="pdp-heading">
              <div class="row between start">
                <span class="pdp-brand">{{ d.product.origin || d.product.category || 'NAMMAANGADI' }}</span>
                <button type="button" class="wish-inline" [class.active]="wishlist.has(d.product.id)"
                        [attr.aria-pressed]="wishlist.has(d.product.id)" (click)="toggleWishlist()">
                  <app-icon name="heart" [size]="17" [filled]="wishlist.has(d.product.id)" />
                  {{ wishlist.has(d.product.id) ? 'Saved' : 'Wishlist' }}
                </button>
              </div>
              <h1>{{ d.product.name }}</h1>
              @if (d.product.rating) {
                <div class="pdp-rating">
                  <span class="rating-chip">
                    {{ d.product.rating.toFixed(1) }} <app-icon name="star" [size]="11" [filled]="true" />
                  </span>
                  <span class="muted small">{{ d.product.reviewCount }} verified ratings</span>
                </div>
              }
            </div>

            <div class="pdp-price">
              <app-price [price]="selected().price" [compareAt]="selected().compareAtPrice" size="lg" />
              @if (discount(); as off) {
                <p class="pdp-save">You save {{ savings() | currency: 'INR' : 'symbol' : '1.0-0' }} ({{ off }}%)</p>
              }
              <p class="muted small">Inclusive of all taxes</p>
            </div>

            @if (d.product.description) {
              <p class="pdp-desc">{{ d.product.description }}</p>
            }

            <div class="pdp-size">
              <div class="row between">
                <span class="field-label">{{ sizeHeading() }}</span>
                @if (d.variants.length > 1) {
                  <span class="muted small">{{ d.variants.length }} options</span>
                }
              </div>
              <div class="variants" role="group" [attr.aria-label]="sizeHeading()">
                @for (v of d.variants; track v.id) {
                  <button type="button"
                          [class.selected]="v.id === selected().id"
                          [attr.aria-pressed]="v.id === selected().id"
                          [disabled]="v.stock <= 0"
                          [attr.aria-label]="(v.variantLabel || v.name) + (v.stock <= 0 ? ' — sold out' : '')"
                          (click)="selectVariant(v)">
                    {{ v.variantLabel || 'One Size' }}
                  </button>
                }
              </div>
              <p class="stock-line" [class.low]="stockState() === 'low'" [class.out]="stockState() === 'out'">
                @switch (stockState()) {
                  @case ('out') { <app-icon name="close" [size]="14" /> Sold out — try another size }
                  @case ('low') { <app-icon name="sparkle" [size]="14" /> Only {{ selected().stock }} left in this size }
                  @default { <app-icon name="check" [size]="14" /> In stock · ready to ship }
                }
              </p>
            </div>

            <div class="pdp-buy">
              <div class="pdp-buy-row">
                <app-quantity [value]="quantity()" [max]="Math.max(1, selected().stock)" [min]="1"
                              (valueChange)="quantity.set($event)" />
                <button type="button" class="btn btn-lg pdp-add" [disabled]="selected().stock <= 0"
                        (click)="addToBag()">
                  <app-icon name="bag" [size]="18" />
                  {{ selected().stock <= 0 ? 'Sold out' : 'Add to bag' }}
                </button>
              </div>
              <button type="button" class="btn btn-outline btn-lg btn-block" [disabled]="selected().stock <= 0"
                      (click)="buyNow()">
                Buy it now <app-icon name="arrow-right" [size]="16" />
              </button>
            </div>

            <ul class="pdp-perks">
              <li><app-icon name="truck" [size]="18" /><div><strong>Free delivery above ₹999</strong><span>Flat ₹79 below ₹999 · PAN-India</span></div></li>
              <li><app-icon name="shield" [size]="18" /><div><strong>Secure payments</strong><span>UPI, cards &amp; netbanking via Razorpay</span></div></li>
              <li><app-icon name="refresh" [size]="18" /><div><strong>Size guidance</strong><span>Fit notes and product details on every style</span></div></li>
            </ul>

            <div class="pdp-accordions">
              <details open>
                <summary>The story <app-icon name="chevron-down" [size]="16" /></summary>
                <p>{{ d.product.story || d.product.description || 'Thoughtfully designed and finished in small batches.' }}</p>
              </details>
              <details>
                <summary>Product details <app-icon name="chevron-down" [size]="16" /></summary>
                <dl class="spec-list">
                  <div><dt>Brand</dt><dd>{{ d.product.origin || 'NAMMAANGADI' }}</dd></div>
                  <div><dt>Category</dt><dd>{{ d.product.category || 'Fashion' }}</dd></div>
                  @if (d.product.variantLabel) {
                    <div><dt>{{ sizeHeading() }}</dt><dd>{{ d.product.variantLabel }}</dd></div>
                  }
                  <div><dt>Style code</dt><dd>{{ d.product.sku || '—' }}</dd></div>
                  <div><dt>Care</dt><dd>Follow the garment care label. Store in a cool, dry place.</dd></div>
                </dl>
              </details>
              <details>
                <summary>Delivery &amp; payment <app-icon name="chevron-down" [size]="16" /></summary>
                <p>Orders are packed and dispatched within 1–2 business days. Delivery takes 3–7 business days across India. Free delivery on orders of ₹999 and above; a flat ₹79 applies below that. Pay securely via Razorpay using UPI, cards or netbanking.</p>
              </details>
            </div>
          </section>
        </div>

        <!-- Related -->
        <section class="section pdp-related" aria-labelledby="related-title">
          <div class="section-head">
            <div>
              <span class="eyebrow">Complete the look</span>
              <h2 id="related-title">You may also like</h2>
            </div>
            @if (d.product.categorySlug) {
              <a class="link-arrow" [routerLink]="['/shop']" [queryParams]="{ category: d.product.categorySlug }">
                More in {{ d.product.category }} <app-icon name="arrow-right" [size]="15" />
              </a>
            }
          </div>
          @if (related().length) {
            <div class="product-grid">
              @for (item of related(); track item.id) {
                <app-product-card [p]="item" />
              }
            </div>
          } @else if (relatedLoading()) {
            <app-skeleton-grid [count]="4" />
          }
        </section>

        <!-- Sticky mobile action bar -->
        <div class="buybar">
          <div class="buybar-info">
            <strong>{{ selected().price | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
            @if (selected().variantLabel) { <span class="muted small">{{ selected().variantLabel }}</span> }
          </div>
          <button type="button" class="btn" [disabled]="selected().stock <= 0" (click)="addToBag()">
            {{ selected().stock <= 0 ? 'Sold out' : 'Add to bag' }}
          </button>
        </div>
      }
    </div>
  `
})
export class ProductDetail implements OnDestroy {
  private route = inject(ActivatedRoute);
  private catalog = inject(Catalog);
  private cart = inject(CartStore);
  private toasts = inject(Toasts);
  private seo = inject(Seo);
  private router = inject(Router);
  private location = inject(Location);
  wishlist = inject(WishlistStore);

  protected readonly Math = Math;

  data = signal<ProductDetailModel | null>(null);
  selected = signal<ProductCard>(EMPTY_PRODUCT);
  activeImage = signal<string | null>(null);
  loading = signal(true);
  error = signal('');
  quantity = signal(1);

  related = signal<ProductCard[]>([]);
  relatedLoading = signal(false);

  private requestSeq = 0;

  gallery = computed(() => {
    const product = this.selected() ?? this.data()?.product;
    return product ? galleryOf(product) : [];
  });

  discount = computed(() => {
    const product = this.selected();
    return product ? offPercent(product.price, product.compareAtPrice) : null;
  });

  savings = computed(() => {
    const product = this.selected();
    if (!product || !product.compareAtPrice || product.compareAtPrice <= product.price) return 0;
    return product.compareAtPrice - product.price;
  });

  stockState = computed<'in' | 'low' | 'out'>(() => {
    const stock = this.selected()?.stock ?? 0;
    if (stock <= 0) return 'out';
    return stock <= 4 ? 'low' : 'in';
  });

  sizeHeading = computed(() => {
    const variants = this.data()?.variants ?? [];
    if (variants.length <= 1) return 'Size';
    const labels = variants.map(v => (v.variantLabel ?? '').toUpperCase());
    if (labels.some(l => l.startsWith('UK '))) return 'Select UK size';
    if (labels.every(l => /^\d+$/.test(l))) return labels.every(l => Number(l) >= 26 && Number(l) <= 36) ? 'Select waist size' : 'Select size';
    return 'Select size';
  });

  crumbs = computed<Crumb[]>(() => {
    const product = this.data()?.product;
    if (!product) return [{ label: 'Home', link: ['/'] }, { label: 'Shop', link: ['/shop'] }];
    const items: Crumb[] = [{ label: 'Home', link: ['/'] }, { label: 'Shop', link: ['/shop'] }];
    if (product.category && product.categorySlug) {
      items.push({ label: product.category, link: ['/shop'], });
    }
    items.push({ label: product.name });
    return items;
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const slug = params.get('slug');
      if (slug) this.loadProduct(slug);
    });
  }

  loadProduct(slug: string) {
    const seq = ++this.requestSeq;
    this.loading.set(true);
    this.error.set('');
    this.related.set([]);
    this.catalog.detail(slug).subscribe({
      next: res => {
        if (seq !== this.requestSeq) return;
        this.data.set(res);
        this.selected.set(res.product);
        this.activeImage.set(galleryOf(res.product)[0] ?? null);
        this.quantity.set(1);
        this.loading.set(false);
        this.seo.set(
          res.product.name,
          res.product.description || `Shop ${res.product.name} at NAMMAANGADI.`,
          res.product.imageUrl
        );
        this.loadRelated(res.product, seq);
      },
      error: () => {
        if (seq !== this.requestSeq) return;
        this.data.set(null);
        this.selected.set(EMPTY_PRODUCT);
        this.loading.set(false);
        this.error.set('This style may have sold out or moved. Explore the rest of the collection instead.');
      }
    });
  }

  private loadRelated(product: ProductCard, seq: number) {
    if (!product.categorySlug) return;
    this.relatedLoading.set(true);
    this.catalog.list({ category: product.categorySlug ?? undefined, sort: 'featured' }).subscribe({
      next: list => {
        if (seq !== this.requestSeq) return;
        this.related.set(list.filter(item => item.variantGroup !== product.variantGroup && item.id !== product.id).slice(0, 4));
        this.relatedLoading.set(false);
      },
      error: () => {
        if (seq !== this.requestSeq) return;
        this.related.set([]);
        this.relatedLoading.set(false);
      }
    });
  }

  selectVariant(variant: ProductCard) {
    if (variant.stock <= 0) return;
    this.selected.set(variant);
    this.quantity.set(1);
    const gallery = galleryOf(variant);
    if (gallery.length) this.activeImage.set(gallery[0]);
    if (variant.slug) {
      this.location.replaceState('/product/' + variant.slug);
    }
  }

  addToBag() {
    const product = this.selected();
    if (!product || product.stock <= 0) return;
    this.cart.add(product, this.quantity());
  }

  buyNow() {
    const product = this.selected();
    if (!product || product.stock <= 0) return;
    this.cart.add(product, this.quantity());
    this.cart.close();
    this.router.navigate(['/checkout']);
  }

  toggleWishlist() {
    const product = this.selected();
    if (!product) return;
    const added = !this.wishlist.has(product.id);
    this.wishlist.toggle(product);
    this.toasts.show(added ? `${product.name} saved to your wishlist.` : `${product.name} removed from wishlist.`);
  }

  ngOnDestroy() {
    this.requestSeq++;
  }
}
