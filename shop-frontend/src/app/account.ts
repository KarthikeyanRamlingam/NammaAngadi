import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';
import { CartStore } from './cart.store';
import { errorMessage, initialsOf } from './format';
import { Icon } from './icon';
import { Address, AddressBody, STATES } from './models';
import { Seo } from './seo';
import { Toasts } from './toast';
import { ConfirmDialog, EmptyState } from './ui';
import { WishlistStore } from './wishlist.store';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink, Icon, ConfirmDialog, EmptyState],
  template: `
    <div class="container page">
      <header class="page-head">
        <div>
          <span class="eyebrow">Your account</span>
          <h1>My Account</h1>
          <p class="muted">Manage your profile, saved addresses and preferences.</p>
        </div>
        <a class="link-arrow" routerLink="/orders"><app-icon name="orders" [size]="15" /> My orders</a>
      </header>

      <div class="account-layout">
        <aside class="account-side">
          <section class="card-panel profile-card">
            <span class="profile-avatar">{{ initials() }}</span>
            <h2>{{ email() || 'Member' }}</h2>
            <span class="role-badge" [class.admin]="auth.isAdmin()">
              <app-icon [name]="auth.isAdmin() ? 'shield' : 'user'" [size]="13" />
              {{ auth.isAdmin() ? 'Studio administrator' : 'NammaAngadi member' }}
            </span>
            <p class="muted small">Your bag, wishlist and order history are linked to this account.</p>

            <nav class="profile-links" aria-label="Account shortcuts">
              <a routerLink="/orders"><app-icon name="orders" [size]="18" /> <span>My orders</span> <app-icon name="chevron-right" [size]="15" /></a>
              <a routerLink="/wishlist"><app-icon name="heart" [size]="18" /> <span>Wishlist</span> <app-icon name="chevron-right" [size]="15" /></a>
              <a routerLink="/cart"><app-icon name="bag" [size]="18" /> <span>Shopping bag</span> <app-icon name="chevron-right" [size]="15" /></a>
              @if (auth.isAdmin()) {
                <a routerLink="/admin"><app-icon name="admin" [size]="18" /> <span>Studio console</span> <app-icon name="chevron-right" [size]="15" /></a>
              }
            </nav>

            <button type="button" class="btn btn-outline btn-block" (click)="signOut()">
              <app-icon name="logout" [size]="16" /> Sign out
            </button>
          </section>

          <section class="card-panel account-settings">
            <h2>Account settings</h2>
            <dl class="account-facts">
              <div><dt>Email</dt><dd>{{ email() || '—' }}</dd></div>
              <div><dt>Access</dt><dd>{{ auth.isAdmin() ? 'Administrator' : 'Customer' }}</dd></div>
              <div><dt>Saved addresses</dt><dd>{{ addresses().length }}</dd></div>
            </dl>
            <p class="muted small">Need to update your sign-in details? Reach out to the NammaAngadi studio team from the contact details in the footer.</p>
          </section>
        </aside>

        <div class="account-main">
          <section class="card-panel">
            <div class="row between wrap gap">
              <div>
                <h2>Saved addresses</h2>
                <p class="muted small">Choose a default address to speed up checkout.</p>
              </div>
              <button type="button" class="btn btn-sm" (click)="toggleForm()">
                <app-icon [name]="showForm() ? 'close' : 'plus'" [size]="15" />
                {{ showForm() ? 'Close form' : 'Add new address' }}
              </button>
            </div>

            @if (showForm()) {
              <form class="address-form" [formGroup]="form" (ngSubmit)="addAddress()" novalidate>
                <div class="form-grid">
                  <div class="field span-2">
                    <label for="acc-name">Full name</label>
                    <input id="acc-name" type="text" formControlName="fullName" autocomplete="name" placeholder="e.g. Ananya Rao"
                           [attr.aria-invalid]="invalid('fullName')" />
                    @if (invalid('fullName')) { <p class="field-error">Full name is required.</p> }
                  </div>
                  <div class="field">
                    <label for="acc-phone">Mobile number</label>
                    <input id="acc-phone" type="tel" formControlName="phone" autocomplete="tel" inputmode="numeric" maxlength="10"
                           placeholder="10-digit mobile number" [attr.aria-invalid]="invalid('phone')" />
                    @if (invalid('phone')) {
                      <p class="field-error">{{ form.controls.phone.hasError('required') ? 'Mobile number is required.' : 'Enter a valid 10-digit Indian mobile number.' }}</p>
                    }
                  </div>
                  <div class="field">
                    <label for="acc-pin">PIN code</label>
                    <input id="acc-pin" type="text" formControlName="pincode" autocomplete="postal-code" inputmode="numeric" maxlength="6"
                           placeholder="6-digit PIN code" [attr.aria-invalid]="invalid('pincode')" />
                    @if (invalid('pincode')) {
                      <p class="field-error">{{ form.controls.pincode.hasError('required') ? 'PIN code is required.' : 'Enter a valid 6-digit PIN code.' }}</p>
                    }
                  </div>
                  <div class="field span-2">
                    <label for="acc-line1">Flat, house no. &amp; street</label>
                    <input id="acc-line1" type="text" formControlName="line1" autocomplete="address-line1" placeholder="House / flat, building, street"
                           [attr.aria-invalid]="invalid('line1')" />
                    @if (invalid('line1')) { <p class="field-error">Address line is required.</p> }
                  </div>
                  <div class="field span-2">
                    <label for="acc-line2">Landmark / area <span class="optional">(optional)</span></label>
                    <input id="acc-line2" type="text" formControlName="line2" autocomplete="address-line2" placeholder="Apartment, landmark, area" />
                  </div>
                  <div class="field">
                    <label for="acc-city">City</label>
                    <input id="acc-city" type="text" formControlName="city" autocomplete="address-level2" placeholder="e.g. Bengaluru"
                           [attr.aria-invalid]="invalid('city')" />
                    @if (invalid('city')) { <p class="field-error">City is required.</p> }
                  </div>
                  <div class="field">
                    <label for="acc-state">State</label>
                    <select id="acc-state" formControlName="state" autocomplete="address-level1" [attr.aria-invalid]="invalid('state')">
                      <option value="" disabled>Select state</option>
                      @for (state of states; track state) { <option [value]="state">{{ state }}</option> }
                    </select>
                    @if (invalid('state')) { <p class="field-error">Please select your state.</p> }
                  </div>
                </div>

                <label class="checkbox-row">
                  <input type="checkbox" [checked]="makeDefault()" (change)="makeDefault.set($any($event.target).checked)" />
                  <span>Make this my default address</span>
                </label>

                @if (formError()) {
                  <div class="alert-banner" role="alert"><app-icon name="close" [size]="16" /> {{ formError() }}</div>
                }

                <div class="form-actions">
                  <button type="submit" class="btn" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save address' }}</button>
                  <button type="button" class="btn btn-outline" (click)="toggleForm()">Cancel</button>
                </div>
              </form>
            }

            @if (loadingAddresses()) {
              <div class="address-grid" aria-busy="true">
                @for (i of [1, 2]; track i) {
                  <div class="address-card"><div class="skel skel-line w-50"></div><div class="skel skel-line w-80"></div><div class="skel skel-line w-40"></div></div>
                }
              </div>
            } @else if (addresses().length) {
              <div class="address-grid">
                @for (addr of addresses(); track addr.id) {
                  <article class="address-card">
                    <div class="row between start">
                      <strong>{{ addr.fullName }}</strong>
                      @if (addr.defaultAddress) { <span class="default-tag">Default</span> }
                    </div>
                    <p>{{ addr.line1 }}@if (addr.line2) {<span>, {{ addr.line2 }}</span>}</p>
                    <p>{{ addr.city }}, {{ addr.state }} — {{ addr.pincode }}</p>
                    <p class="muted small">Phone: {{ addr.phone }}</p>
                    <button type="button" class="link-btn danger" (click)="deleteTarget.set(addr)">
                      <app-icon name="trash" [size]="14" /> Remove address
                    </button>
                  </article>
                }
              </div>
            } @else if (!showForm()) {
              <div class="address-empty">
                <app-empty-state
                  icon="map-pin"
                  title="No saved addresses"
                  text="Add an address now and it will be ready the next time you check out."
                  actionLabel="Add an address"
                  (action)="showForm.set(true)" />
              </div>
            }
          </section>
        </div>
      </div>
    </div>

    <app-confirm-dialog
      [open]="deleteTarget() !== null"
      title="Remove this address?"
      [message]="'This will remove ' + (deleteTarget()?.fullName ?? 'the address') + ' from your saved addresses.'"
      confirmLabel="Remove"
      cancelLabel="Keep it"
      [danger]="true"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)" />
  `
})
export class Account {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private toasts = inject(Toasts);
  auth = inject(AuthService);
  private cart = inject(CartStore);
  private wishlist = inject(WishlistStore);
  private seo = inject(Seo);

  states = STATES;
  addresses = signal<Address[]>([]);
  loadingAddresses = signal(true);
  showForm = signal(false);
  saving = signal(false);
  formError = signal('');
  makeDefault = signal(false);
  deleteTarget = signal<Address | null>(null);

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    line1: ['', [Validators.required, Validators.maxLength(120)]],
    line2: ['', [Validators.maxLength(120)]],
    city: ['', [Validators.required, Validators.maxLength(60)]],
    state: ['', [Validators.required]],
    pincode: ['', [Validators.required, Validators.pattern(/^[1-9][0-9]{5}$/)]]
  });

  initials = () => initialsOf(this.auth.email());
  email = () => this.auth.email();

  constructor() {
    this.seo.set('My Account', 'Manage your NAMMAANGADI profile and addresses.');
    this.loadAddresses();
  }

  loadAddresses() {
    this.loadingAddresses.set(true);
    this.http.get<Address[]>('/api/addresses').subscribe({
      next: list => {
        this.addresses.set(list);
        this.loadingAddresses.set(false);
      },
      error: () => {
        this.addresses.set([]);
        this.loadingAddresses.set(false);
      }
    });
  }

  toggleForm() {
    this.showForm.update(open => !open);
    this.formError.set('');
    if (this.showForm()) {
      this.form.reset();
      this.makeDefault.set(false);
    }
  }

  invalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  addAddress() {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please complete the highlighted fields.');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    const v = this.form.getRawValue();
    const body: AddressBody = {
      fullName: v.fullName.trim(),
      phone: v.phone.trim(),
      line1: v.line1.trim(),
      line2: v.line2.trim() || null,
      city: v.city.trim(),
      state: v.state,
      pincode: v.pincode.trim(),
      defaultAddress: this.makeDefault()
    };
    this.http.post<Address>('/api/addresses', body).subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toasts.show('Address saved.');
        this.loadAddresses();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err, 'Could not save that address. Please review the details.'));
      }
    });
  }

  confirmDelete() {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleteTarget.set(null);
    this.http.delete(`/api/addresses/${target.id}`).subscribe({
      next: () => {
        this.toasts.show('Address removed.');
        this.loadAddresses();
      },
      error: err => this.toasts.show(errorMessage(err, 'Could not remove that address.'))
    });
  }

  signOut() {
    this.auth.logout();
    this.cart.clearPromo();
    this.cart.refresh();
    this.wishlist.refresh();
    this.toasts.show('You have been signed out.');
    this.router.navigate(['/']);
  }
}
