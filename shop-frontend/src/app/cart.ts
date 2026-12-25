import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from './cart.store';
import { Icon } from './icon';
import { Seo } from './seo';
import { EmptyState, QuantitySelector } from './ui';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, CurrencyPipe, Icon, QuantitySelector, EmptyState],
  template: `
    <div class="container page">
      <header class="page-head">
        <div>
          <span class="eyebrow">Your selection</span>
          <h1>Shopping Bag</h1>
          <p class="muted">{{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'items' }} reserved for you</p>
        </div>
        <a class="link-arrow" routerLink="/shop"><app-icon name="arrow-left" [size]="15" /> Continue shopping</a>
      </header>

      @if (!cart.lines().length) {
        <div class="card-panel empty-panel">
          <app-empty-state
            icon="bag"
            title="Your bag is feeling light"
            text="Discover contemporary silhouettes, handcrafted ethnic wear and accessories made for every day."
            actionLabel="Explore the collection"
            [actionLink]="['/shop']" />
        </div>
      } @else {
        <div class="cart-layout">
          <section class="cart-lines" aria-label="Items in your bag">
            @for (line of cart.lines(); track line.productId) {
              <article class="cart-line">
                <a class="cart-thumb" [routerLink]="['/product', line.slug || line.productId]">
                  @if (line.imageUrl) {
                    <img [src]="line.imageUrl" [alt]="line.name" width="180" height="225" />
                  } @else {
                    <span class="cart-thumb-ph">NA</span>
                  }
                </a>

                <div class="cart-line-body">
                  <div class="row between start gap">
                    <div>
                      <a class="cart-line-name" [routerLink]="['/product', line.slug || line.productId]">{{ line.name }}</a>
                      @if (line.unit) {
                        <p class="cart-line-meta">Size: <strong>{{ line.unit }}</strong></p>
                      }
                      @if (line.stock <= 4) {
                        <p class="cart-line-low">Only {{ line.stock }} left</p>
                      }
                    </div>
                    <button type="button" class="icon-btn danger" [attr.aria-label]="'Remove ' + line.name"
                            (click)="cart.remove(line)">
                      <app-icon name="trash" [size]="18" />
                    </button>
                  </div>

                  <div class="cart-line-foot">
                    <app-quantity [value]="line.quantity" [max]="line.stock" (valueChange)="cart.setQuantity(line, $event)" />
                    <div class="cart-line-prices">
                      <strong>{{ line.price * line.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                      <span class="muted small">{{ line.price | currency: 'INR' : 'symbol' : '1.0-0' }} each</span>
                    </div>
                  </div>
                </div>
              </article>
            }

            <div class="cart-assurance">
              <div><app-icon name="shield" [size]="19" /><span><strong>Secure checkout</strong><small>Encrypted payments via Razorpay</small></span></div>
              <div><app-icon name="truck" [size]="19" /><span><strong>Fast dispatch</strong><small>Within 1–2 business days</small></span></div>
              <div><app-icon name="refresh" [size]="19" /><span><strong>Easy size help</strong><small>Check fit notes on each style</small></span></div>
            </div>
          </section>

          <aside class="cart-summary card-panel" aria-label="Order summary">
            <h2>Order summary</h2>

            @if (cart.quote(); as q) {
              @if (q.amountToFreeShipping > 0) {
                <div class="ship-note">
                  <span>Add <strong>{{ q.amountToFreeShipping | currency: 'INR' : 'symbol' : '1.0-0' }}</strong> more to unlock free delivery</span>
                  <div class="ship-track"><span [style.width.%]="shippingProgress()"></span></div>
                </div>
              } @else {
                <div class="ship-note success"><app-icon name="check" [size]="15" /> You've unlocked free delivery</div>
              }
            }

            <div class="promo-box">
              <label for="promo">Have a promo code?</label>
              <div class="promo-row">
                <input id="promo" type="text" placeholder="Enter code" autocomplete="off"
                       [value]="promoInput()" (input)="onPromoInput($event)" (keyup.enter)="applyPromo()" />
                <button type="button" class="btn btn-outline btn-sm" (click)="applyPromo()" [disabled]="!promoInput().trim()">
                  Apply
                </button>
              </div>
              @if (cart.promoError()) {
                <p class="field-error" role="alert">{{ cart.promoError() }}</p>
              } @else if (cart.quote()?.promoCode) {
                <p class="promo-ok"><app-icon name="check" [size]="14" /> {{ cart.quote()!.promoCode }} applied</p>
              }
            </div>

            <dl class="summary-list">
              <div><dt>Subtotal</dt><dd>{{ subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              @if (cart.quote()?.discount) {
                <div class="discount-row"><dt>Discount</dt><dd>− {{ cart.quote()!.discount | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              }
              <div>
                <dt>Delivery</dt>
                <dd>
                  @if (cart.quote(); as q) {
                    {{ q.shipping === 0 ? 'Free' : (q.shipping | currency: 'INR' : 'symbol' : '1.0-0') }}
                  } @else {
                    <span class="muted">Calculating…</span>
                  }
                </dd>
              </div>
              <div class="summary-total"><dt>Total</dt><dd>{{ total() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
            </dl>

            <a class="btn btn-lg btn-block" routerLink="/checkout">
              Proceed to checkout <app-icon name="arrow-right" [size]="16" />
            </a>
            <p class="summary-note"><app-icon name="lock" [size]="14" /> Secure checkout · Free delivery above ₹999</p>
            <a class="btn btn-outline btn-block" routerLink="/shop">Continue shopping</a>
          </aside>
        </div>
      }
    </div>
  `
})
export class Cart {
  cart = inject(CartStore);
  private seo = inject(Seo);

  promoInput = signal('');

  subtotal = computed(() => {
    const quote = this.cart.quote();
    if (quote) return quote.subtotal;
    return this.cart.lines().reduce((sum, line) => sum + line.price * line.quantity, 0);
  });

  total = computed(() => {
    const quote = this.cart.quote();
    if (quote) return quote.total;
    return this.subtotal();
  });

  shippingProgress = computed(() => {
    const quote = this.cart.quote();
    if (!quote || quote.freeShippingAt <= 0) return 0;
    const merchandise = Math.max(0, quote.subtotal - quote.discount);
    return Math.min(100, Math.round((merchandise / quote.freeShippingAt) * 100));
  });

  constructor() {
    this.seo.set('Shopping Bag', 'Review your NAMMAANGADI shopping bag before checkout.');
    this.promoInput.set(this.cart.promoCode());
  }

  onPromoInput(event: Event) {
    this.promoInput.set((event.target as HTMLInputElement).value);
  }

  applyPromo() {
    const code = this.promoInput().trim();
    if (!code) return;
    this.cart.applyPromo(code);
  }
}
