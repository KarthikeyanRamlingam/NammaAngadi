import { CurrencyPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartStore } from './cart.store';
import { errorMessage } from './format';
import { Icon } from './icon';
import { Address, AddressBody, CheckoutBody, STATES, StoreOrder } from './models';
import { Seo } from './seo';
import { EmptyState } from './ui';

function newIdempotencyKey(): string {
  const uuid = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : '';
  if (uuid) return uuid;
  return 'na-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
}

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, Icon, EmptyState],
  template: `
    <div class="container page">
      <header class="page-head">
        <div>
          <span class="eyebrow">Secure checkout</span>
          <h1>Checkout</h1>
          <p class="muted">Confirm your delivery details and place your order.</p>
        </div>
        <a class="link-arrow" routerLink="/cart"><app-icon name="arrow-left" [size]="15" /> Back to bag</a>
      </header>

      @if (!cart.lines().length) {
        <div class="card-panel empty-panel">
          <app-empty-state
            icon="bag"
            title="Your bag is empty"
            text="Add a style to your bag before checking out."
            actionLabel="Explore the collection"
            [actionLink]="['/shop']" />
        </div>
      } @else {
        <ol class="steps" aria-label="Checkout progress">
          <li class="done"><span>1</span> Bag</li>
          <li class="active"><span>2</span> Delivery &amp; payment</li>
          <li><span>3</span> Confirmation</li>
        </ol>

        <form class="checkout-layout" [formGroup]="form" (ngSubmit)="placeOrder()" novalidate>
          <div class="checkout-main">
            @if (addresses().length) {
              <section class="card-panel checkout-card">
                <div class="row between">
                  <h2>Saved addresses</h2>
                  <a class="link-btn" routerLink="/account">Manage addresses</a>
                </div>
                <div class="saved-addresses" role="radiogroup" aria-label="Saved addresses">
                  @for (addr of addresses(); track addr.id) {
                    <button type="button" class="address-option" role="radio"
                            [attr.aria-checked]="selectedAddressId() === addr.id"
                            [class.selected]="selectedAddressId() === addr.id"
                            (click)="useAddress(addr)">
                      <span class="radio-dot" aria-hidden="true"></span>
                      <span class="address-copy">
                        <strong>{{ addr.fullName }} <small>{{ addr.phone }}</small></strong>
                        <span>{{ addr.line1 }}@if (addr.line2) {<span>, {{ addr.line2 }}</span>}</span>
                        <span>{{ addr.city }}, {{ addr.state }} — {{ addr.pincode }}</span>
                        @if (addr.defaultAddress) { <em>Default</em> }
                      </span>
                    </button>
                  }
                </div>
              </section>
            }

            <section class="card-panel checkout-card">
              <div class="row between">
                <h2>Delivery address</h2>
                @if (selectedAddressId() !== null) {
                  <button type="button" class="link-btn" (click)="clearSelection()">Enter a new address</button>
                }
              </div>

              <div class="form-grid">
                <div class="field span-2">
                  <label for="fullName">Full name</label>
                  <input id="fullName" type="text" formControlName="fullName" autocomplete="name" placeholder="e.g. Ananya Rao"
                         [attr.aria-invalid]="invalid('fullName')" aria-describedby="fullName-err" />
                  @if (invalid('fullName')) {
                    <p class="field-error" id="fullName-err">{{ errorFor('fullName') }}</p>
                  }
                </div>

                <div class="field">
                  <label for="phone">Mobile number</label>
                  <input id="phone" type="tel" formControlName="phone" autocomplete="tel" inputmode="numeric" maxlength="10"
                         placeholder="10-digit mobile number" [attr.aria-invalid]="invalid('phone')" aria-describedby="phone-err" />
                  @if (invalid('phone')) {
                    <p class="field-error" id="phone-err">{{ errorFor('phone') }}</p>
                  }
                </div>

                <div class="field">
                  <label for="pincode">PIN code</label>
                  <input id="pincode" type="text" formControlName="pincode" autocomplete="postal-code" inputmode="numeric" maxlength="6"
                         placeholder="6-digit PIN code" [attr.aria-invalid]="invalid('pincode')" aria-describedby="pincode-err" />
                  @if (invalid('pincode')) {
                    <p class="field-error" id="pincode-err">{{ errorFor('pincode') }}</p>
                  }
                </div>

                <div class="field span-2">
                  <label for="line1">Flat, house no. &amp; street</label>
                  <input id="line1" type="text" formControlName="line1" autocomplete="address-line1" placeholder="House / flat, building, street"
                         [attr.aria-invalid]="invalid('line1')" aria-describedby="line1-err" />
                  @if (invalid('line1')) {
                    <p class="field-error" id="line1-err">{{ errorFor('line1') }}</p>
                  }
                </div>

                <div class="field span-2">
                  <label for="line2">Landmark / area <span class="optional">(optional)</span></label>
                  <input id="line2" type="text" formControlName="line2" autocomplete="address-line2" placeholder="Apartment, landmark, area" />
                </div>

                <div class="field">
                  <label for="city">City</label>
                  <input id="city" type="text" formControlName="city" autocomplete="address-level2" placeholder="e.g. Bengaluru"
                         [attr.aria-invalid]="invalid('city')" aria-describedby="city-err" />
                  @if (invalid('city')) {
                    <p class="field-error" id="city-err">{{ errorFor('city') }}</p>
                  }
                </div>

                <div class="field">
                  <label for="state">State</label>
                  <select id="state" formControlName="state" autocomplete="address-level1"
                          [attr.aria-invalid]="invalid('state')" aria-describedby="state-err">
                    <option value="" disabled>Select state</option>
                    @for (state of states; track state) {
                      <option [value]="state">{{ state }}</option>
                    }
                  </select>
                  @if (invalid('state')) {
                    <p class="field-error" id="state-err">{{ errorFor('state') }}</p>
                  }
                </div>
              </div>

              @if (selectedAddressId() === null) {
                <label class="checkbox-row">
                  <input type="checkbox" [checked]="saveAddress()" (change)="saveAddress.set($any($event.target).checked)" />
                  <span>Save this address to my account for next time</span>
                </label>
              }
            </section>

            <section class="card-panel checkout-card">
              <h2>Payment</h2>
              <div class="pay-method">
                <span class="radio-dot selected" aria-hidden="true"></span>
                <div>
                  <strong>Pay securely online</strong>
                  <p class="muted small">UPI, credit &amp; debit cards, netbanking and wallets via Razorpay. You'll complete payment on the next step.</p>
                </div>
                <app-icon name="shield" [size]="22" />
              </div>
            </section>

            @if (error()) {
              <div class="alert-banner" role="alert">
                <app-icon name="close" [size]="16" /> {{ error() }}
              </div>
            }
          </div>

          <aside class="checkout-summary card-panel" aria-label="Order summary">
            <h2>Order summary</h2>

            <ul class="summary-lines">
              @for (line of cart.lines(); track line.productId) {
                <li>
                  <div class="summary-thumb">
                    @if (line.imageUrl) { <img [src]="line.imageUrl" [alt]="line.name" width="64" height="80" /> }
                    <span class="summary-qty">{{ line.quantity }}</span>
                  </div>
                  <div class="summary-line-copy">
                    <strong>{{ line.name }}</strong>
                    @if (line.unit) { <small>Size: {{ line.unit }}</small> }
                    <small>Qty {{ line.quantity }}</small>
                  </div>
                  <span class="summary-line-price">{{ line.price * line.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
                </li>
              }
            </ul>

            <dl class="summary-list">
              <div><dt>Subtotal</dt><dd>{{ subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              @if (cart.quote()?.discount) {
                <div class="discount-row">
                  <dt>Discount @if (cart.quote()!.promoCode) { <span class="promo-tag">{{ cart.quote()!.promoCode }}</span> }</dt>
                  <dd>− {{ cart.quote()!.discount | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
                </div>
              }
              <div>
                <dt>Delivery</dt>
                <dd>
                  @if (cart.quote(); as q) {
                    {{ q.shipping === 0 ? 'Free' : (q.shipping | currency: 'INR' : 'symbol' : '1.0-0') }}
                  } @else { — }
                </dd>
              </div>
              <div class="summary-total"><dt>Total payable</dt><dd>{{ total() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
            </dl>

            <button type="submit" class="btn btn-lg btn-block" [disabled]="busy()">
              @if (busy()) {
                Processing…
              } @else {
                Place order · {{ total() | currency: 'INR' : 'symbol' : '1.0-0' }}
              }
            </button>
            <p class="summary-note"><app-icon name="lock" [size]="14" /> By placing this order you agree to complete payment securely via Razorpay.</p>
            <a class="link-btn center" routerLink="/cart">Edit bag</a>
          </aside>
        </form>
      }
    </div>
  `
})
export class Checkout {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private seo = inject(Seo);
  cart = inject(CartStore);

  states = STATES;
  addresses = signal<Address[]>([]);
  selectedAddressId = signal<number | null>(null);
  saveAddress = signal(true);
  busy = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    line1: ['', [Validators.required, Validators.maxLength(120)]],
    line2: ['', [Validators.maxLength(120)]],
    city: ['', [Validators.required, Validators.maxLength(60)]],
    state: ['', [Validators.required]],
    pincode: ['', [Validators.required, Validators.pattern(/^[1-9][0-9]{5}$/)]]
  });

  subtotal = computed(() => {
    const quote = this.cart.quote();
    return quote ? quote.subtotal : this.cart.lines().reduce((sum, line) => sum + line.price * line.quantity, 0);
  });

  total = computed(() => {
    const quote = this.cart.quote();
    return quote ? quote.total : this.subtotal();
  });

  private idempotencyKey = newIdempotencyKey();

  constructor() {
    this.seo.set('Checkout', 'Secure checkout at NAMMAANGADI.');
    if (!this.cart.lines().length) this.cart.refresh();
    this.loadAddresses();
  }

  private loadAddresses() {
    this.http.get<Address[]>('/api/addresses').subscribe({
      next: list => {
        this.addresses.set(list);
        const preferred = list.find(a => a.defaultAddress) ?? list[0];
        if (preferred && !this.form.dirty) this.useAddress(preferred);
      },
      error: () => this.addresses.set([])
    });
  }

  useAddress(addr: Address) {
    this.selectedAddressId.set(addr.id);
    this.form.patchValue({
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 ?? '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  clearSelection() {
    this.selectedAddressId.set(null);
  }

  invalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  errorFor(name: string): string {
    const control = this.form.get(name);
    if (!control?.errors) return '';
    if (control.errors['required']) return 'This field is required.';
    if (control.errors['pattern']) {
      return name === 'phone' ? 'Enter a valid 10-digit Indian mobile number.' : 'Enter a valid 6-digit PIN code.';
    }
    if (control.errors['maxlength']) return 'This entry is too long.';
    return 'Please check this field.';
  }

  placeOrder() {
    if (this.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please complete the highlighted delivery details.');
      return;
    }
    this.busy.set(true);
    this.error.set('');

    const v = this.form.getRawValue();
    const body: CheckoutBody = {
      idempotencyKey: this.idempotencyKey,
      promoCode: this.cart.promoCode().trim() || null,
      fullName: v.fullName.trim(),
      phone: v.phone.trim(),
      line1: v.line1.trim(),
      line2: v.line2.trim() || null,
      city: v.city.trim(),
      state: v.state,
      pincode: v.pincode.trim()
    };

    const saveNewAddress = this.selectedAddressId() === null && this.saveAddress();
    const addressToSave: AddressBody = {
      fullName: body.fullName,
      phone: body.phone,
      line1: body.line1,
      line2: body.line2,
      city: body.city,
      state: body.state,
      pincode: body.pincode
    };

    this.http.post<StoreOrder>('/api/orders/checkout', body).subscribe({
      next: order => {
        const finish = () => {
          this.cart.resetAfterOrder();
          this.busy.set(false);
          this.router.navigate(['/orders', order.id], { queryParams: { pay: '1', placed: '1' } });
        };
        if (saveNewAddress) {
          this.http.post('/api/addresses', addressToSave).subscribe({ next: finish, error: finish });
        } else {
          finish();
        }
      },
      error: err => {
        this.busy.set(false);
        this.error.set(errorMessage(err, 'We could not place your order. Please review your bag and try again.'));
      }
    });
  }
}
