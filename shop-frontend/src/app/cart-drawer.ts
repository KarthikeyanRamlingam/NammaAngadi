import { CurrencyPipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, computed, effect, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from './cart.store';
import { Icon } from './icon';
import { QuantitySelector } from './ui';

@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink, CurrencyPipe, Icon, QuantitySelector],
  host: { '(document:keydown.escape)': 'cart.close()' },
  template: `
    @if (cart.open()) {
      <div class="overlay" (click)="cart.close()"></div>
      <aside class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
        <header class="drawer-head">
          <div>
            <span class="eyebrow">Your selection</span>
            <h2 id="cart-drawer-title">Shopping Bag <small>({{ cart.count() }})</small></h2>
          </div>
          <button #closeBtn type="button" class="icon-btn" aria-label="Close shopping bag" (click)="cart.close()">
            <app-icon name="close" [size]="22" />
          </button>
        </header>

        @if (cart.lines().length) {
          <div class="drawer-body">
            @if (cart.quote(); as q) {
              @if (q.amountToFreeShipping > 0) {
                <div class="ship-note">
                  <span>Add <strong>{{ q.amountToFreeShipping | currency: 'INR' : 'symbol' : '1.0-0' }}</strong> more for free delivery</span>
                  <div class="ship-track"><span [style.width.%]="shippingProgress()"></span></div>
                </div>
              } @else {
                <div class="ship-note success"><app-icon name="check" [size]="15" /> You've unlocked free delivery</div>
              }
            }

            @for (line of cart.lines(); track line.productId) {
              <div class="drawer-line">
                <a class="thumb" [routerLink]="['/product', line.slug || line.productId]" (click)="cart.close()">
                  @if (line.imageUrl) { <img [src]="line.imageUrl" [alt]="line.name" /> }
                </a>
                <div class="drawer-line-info">
                  <div class="row between start">
                    <a class="line-name" [routerLink]="['/product', line.slug || line.productId]" (click)="cart.close()">{{ line.name }}</a>
                    <button type="button" class="icon-btn sm danger" [attr.aria-label]="'Remove ' + line.name" (click)="cart.remove(line)">
                      <app-icon name="trash" [size]="16" />
                    </button>
                  </div>
                  @if (line.unit) { <span class="muted small">Size: {{ line.unit }}</span> }
                  <div class="row between">
                    <app-quantity [value]="line.quantity" [max]="line.stock" [small]="true" (valueChange)="cart.setQuantity(line, $event)" />
                    <strong>{{ line.price * line.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                  </div>
                </div>
              </div>
            }
          </div>

          <footer class="drawer-foot">
            <div class="row between"><span>Subtotal</span><strong>{{ (cart.quote()?.subtotal ?? subtotal()) | currency: 'INR' : 'symbol' : '1.0-0' }}</strong></div>
            <div class="row between muted small">
              <span>Delivery</span>
              <span>{{ deliveryText() }}</span>
            </div>
            @if (cart.quote()?.discount) {
              <div class="row between small discount-row"><span>Savings</span><span>− {{ cart.quote()!.discount | currency: 'INR' : 'symbol' : '1.0-0' }}</span></div>
            }
            <div class="row between drawer-total">
              <span>Total</span>
              <strong>{{ (cart.quote()?.total ?? subtotal()) | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
            </div>
            <a class="btn btn-block" routerLink="/checkout" (click)="cart.close()">Checkout <app-icon name="arrow-right" [size]="16" /></a>
            <a class="btn btn-outline btn-block" routerLink="/cart" (click)="cart.close()">View shopping bag</a>
          </footer>
        } @else {
          <div class="drawer-empty">
            <div class="empty-icon"><app-icon name="bag" [size]="28" /></div>
            <h3>Your bag is empty</h3>
            <p class="muted">Explore the new season and add something you love.</p>
            <a class="btn" routerLink="/shop" (click)="cart.close()">Shop the collection</a>
          </div>
        }
      </aside>
    }
  `
})
export class CartDrawer implements OnDestroy {
  cart = inject(CartStore);

  private closeBtn = viewChild<ElementRef<HTMLButtonElement>>('closeBtn');
  private lastFocused: HTMLElement | null = null;
  private wasOpen = false;
  private locked = false;

  constructor() {
    effect(() => {
      const isOpen = this.cart.open();
      if (isOpen && !this.wasOpen) {
        this.lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        document.body.classList.add('lock');
        this.locked = true;
        setTimeout(() => this.closeBtn()?.nativeElement.focus(), 0);
      } else if (!isOpen && this.wasOpen) {
        this.release();
      }
      this.wasOpen = isOpen;
    });
  }

  ngOnDestroy() {
    this.release();
  }

  private release() {
    if (this.locked) {
      document.body.classList.remove('lock');
      this.locked = false;
    }
    const target = this.lastFocused;
    this.lastFocused = null;
    if (target && document.contains(target)) target.focus();
  }

  subtotal = computed(() => this.cart.lines().reduce((sum, line) => sum + line.price * line.quantity, 0));

  deliveryText = computed(() => {
    const quote = this.cart.quote();
    if (!quote) return 'Calculated at checkout';
    return quote.shipping === 0 ? 'Free' : quote.shipping.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  });

  shippingProgress = computed(() => {
    const quote = this.cart.quote();
    if (!quote || quote.freeShippingAt <= 0) return 0;
    const merchandise = Math.max(0, quote.subtotal - quote.discount);
    return Math.min(100, Math.round((merchandise / quote.freeShippingAt) * 100));
  });
}
