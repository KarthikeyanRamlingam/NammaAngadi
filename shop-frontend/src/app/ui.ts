import { Component, ElementRef, OnDestroy, effect, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Icon, IconName } from './icon';
import { offPercent } from './format';

/** Price with MRP strike-through and discount percentage. */
@Component({
  selector: 'app-price',
  imports: [CurrencyPipe],
  template: `
    <span class="price" [class.lg]="size() === 'lg'" [class.sm]="size() === 'sm'">
      <strong>{{ price() | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
      @if (compareAt() && compareAt()! > price()) {
        <s>{{ compareAt() | currency: 'INR' : 'symbol' : '1.0-0' }}</s>
        @if (discount(); as off) {
          <em>{{ off }}% off</em>
        }
      }
    </span>
  `,
  styles: `:host { display: inline-block; }`
})
export class PriceDisplay {
  readonly price = input.required<number>();
  readonly compareAt = input<number | null>(null);
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly discount = () => offPercent(this.price(), this.compareAt());
}

/** Heart toggle button that syncs with the wishlist store through its parent. */
@Component({
  selector: 'app-wishlist-button',
  imports: [Icon],
  template: `
    <button type="button" class="wish-btn" [class.active]="active()" [class.bare]="bare()"
            [attr.aria-pressed]="active()" [attr.aria-label]="active() ? 'Remove from wishlist' : 'Add to wishlist'"
            (click)="clicked.emit($event)">
      <app-icon name="heart" [size]="18" [filled]="active()" />
    </button>
  `
})
export class WishlistButton {
  readonly active = input(false);
  readonly bare = input(false);
  readonly clicked = output<Event>();
}

@Component({
  selector: 'app-quantity',
  imports: [Icon],
  template: `
    <div class="qty" [class.sm]="small()">
      <button type="button" aria-label="Decrease quantity" (click)="step(-1)" [disabled]="value() <= min()">
        <app-icon name="minus" [size]="15" />
      </button>
      <span aria-live="polite">{{ value() }}</span>
      <button type="button" aria-label="Increase quantity" (click)="step(1)" [disabled]="value() >= max()">
        <app-icon name="plus" [size]="15" />
      </button>
    </div>
  `
})
export class QuantitySelector {
  readonly value = input.required<number>();
  readonly min = input(1);
  readonly max = input(10);
  readonly small = input(false);
  readonly valueChange = output<number>();

  step(delta: number) {
    const next = Math.min(this.max(), Math.max(this.min(), this.value() + delta));
    if (next !== this.value()) this.valueChange.emit(next);
  }
}

export interface Crumb {
  label: string;
  link?: (string | number)[];
}

@Component({
  selector: 'app-breadcrumbs',
  imports: [RouterLink],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      @for (item of items(); track item.label; let last = $last) {
        @if (!last && item.link) {
          <a [routerLink]="item.link">{{ item.label }}</a>
          <span aria-hidden="true">/</span>
        } @else {
          <span aria-current="page">{{ item.label }}</span>
        }
      }
    </nav>
  `
})
export class Breadcrumbs {
  readonly items = input.required<Crumb[]>();
}

@Component({
  selector: 'app-empty-state',
  imports: [RouterLink, Icon],
  template: `
    <div class="empty-state">
      <div class="empty-icon"><app-icon [name]="icon()" [size]="30" /></div>
      <h2>{{ title() }}</h2>
      @if (text()) { <p>{{ text() }}</p> }
      @if (actionLabel() && actionLink()) {
        <a class="btn" [routerLink]="actionLink()">{{ actionLabel() }}</a>
      } @else if (actionLabel()) {
        <button type="button" class="btn" (click)="action.emit()">{{ actionLabel() }}</button>
      }
    </div>
  `
})
export class EmptyState {
  readonly icon = input<IconName>('bag');
  readonly title = input.required<string>();
  readonly text = input('');
  readonly actionLabel = input('');
  readonly actionLink = input<(string | number)[] | null>(null);
  readonly action = output<void>();
}

@Component({
  selector: 'app-skeleton-grid',
  template: `
    <div class="product-grid" aria-hidden="true">
      @for (item of items(); track item) {
        <div class="skel-card">
          <div class="skel skel-media"></div>
          <div class="skel skel-line w-40"></div>
          <div class="skel skel-line w-80"></div>
          <div class="skel skel-line w-55"></div>
        </div>
      }
    </div>
  `
})
export class SkeletonGrid {
  readonly count = input(8);
  readonly items = () => Array.from({ length: this.count() }, (_, i) => i);
}

@Component({
  selector: 'app-confirm-dialog',
  host: { '(document:keydown.escape)': 'onEscape()' },
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="cancelled.emit()">
        <div class="modal" role="alertdialog" aria-modal="true" [attr.aria-label]="title()"
             aria-describedby="confirm-dialog-message" (click)="$event.stopPropagation()">
          <h2>{{ title() }}</h2>
          <p id="confirm-dialog-message">{{ message() }}</p>
          <div class="modal-actions">
            <button #cancelBtn type="button" class="btn btn-outline" (click)="cancelled.emit()">{{ cancelLabel() }}</button>
            <button type="button" class="btn" [class.danger]="danger()" (click)="confirmed.emit()">{{ confirmLabel() }}</button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialog implements OnDestroy {
  readonly open = input(false);
  readonly title = input('Are you sure?');
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Keep it');
  readonly danger = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private cancelBtn = viewChild<ElementRef<HTMLButtonElement>>('cancelBtn');
  private lastFocused: HTMLElement | null = null;
  private wasOpen = false;
  private locked = false;

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen && !this.wasOpen) {
        this.lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        document.body.classList.add('lock');
        this.locked = true;
        setTimeout(() => this.cancelBtn()?.nativeElement.focus(), 0);
      } else if (!isOpen && this.wasOpen) {
        this.release();
      }
      this.wasOpen = isOpen;
    });
  }

  onEscape() {
    if (this.open()) this.cancelled.emit();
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
}
