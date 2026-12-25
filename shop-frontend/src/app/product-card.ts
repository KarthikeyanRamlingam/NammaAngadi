import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';
import { PriceDisplay, WishlistButton } from './ui';
import { ProductCard as Product } from './models';
import { WishlistStore } from './wishlist.store';
import { Toasts } from './toast';
import { galleryOf, productLink } from './format';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, Icon, PriceDisplay, WishlistButton],
  template: `
    <article class="pcard">
      <div class="pcard-media">
        <a [routerLink]="link()" class="pcard-link" [attr.aria-label]="p().name">
          @if (p().imageUrl) {
            <img class="base" [src]="p().imageUrl" [alt]="p().imageAlt || p().name" loading="lazy" width="600" height="750" />
            @if (hoverImage(); as alt) {
              <img class="alt" [src]="alt" alt="" loading="lazy" width="600" height="750" aria-hidden="true" />
            }
          } @else {
            <span class="pcard-placeholder">NAMMAANGADI</span>
          }
        </a>
        <div class="pcard-badges">
          @if (discount(); as off) {
            <span class="badge badge-sale">{{ off }}% off</span>
          }
          @if (tag()) {
            <span class="badge badge-dark">{{ tag() }}</span>
          }
        </div>
        <app-wishlist-button [active]="wishlist.has(p().id)" (clicked)="toggleWishlist($event)" />
        <a class="pcard-cta" [routerLink]="link()">Shop now <app-icon name="arrow-right" [size]="14" /></a>
      </div>

      <div class="pcard-info">
        <span class="pcard-brand">{{ p().origin || p().category || 'NAMMAANGADI' }}</span>
        <h3><a [routerLink]="link()">{{ p().name }}</a></h3>
        <app-price [price]="p().price" [compareAt]="p().compareAtPrice" size="sm" />
        @if (p().rating) {
          <span class="rating">
            <app-icon name="star" [size]="11" [filled]="true" />
            {{ p().rating!.toFixed(1) }}
            @if (p().reviewCount) { <small>({{ p().reviewCount }})</small> }
          </span>
        }
      </div>
    </article>
  `
})
export class ProductCardComponent {
  wishlist = inject(WishlistStore);
  private toasts = inject(Toasts);

  readonly p = input.required<Product>();
  readonly tag = input('');

  readonly link = computed(() => productLink(this.p()));
  readonly discount = computed(() => {
    const product = this.p();
    if (!product.compareAtPrice || product.compareAtPrice <= product.price) return null;
    return Math.round((1 - product.price / product.compareAtPrice) * 100);
  });
  readonly hoverImage = computed(() => {
    const gallery = galleryOf(this.p());
    return gallery.length > 1 ? gallery[1] : null;
  });

  toggleWishlist(event: Event) {
    event.preventDefault();
    event.stopPropagation();
    const added = !this.wishlist.has(this.p().id);
    this.wishlist.toggle(this.p());
    this.toasts.show(added ? `${this.p().name} saved to your wishlist.` : `${this.p().name} removed from wishlist.`);
  }
}
