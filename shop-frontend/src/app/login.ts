import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';
import { CartStore } from './cart.store';
import { errorMessage } from './format';
import { Icon } from './icon';
import { Seo } from './seo';
import { WishlistStore } from './wishlist.store';

const HERO = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1100&q=80';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  template: `
    <div class="container auth-page">
      <section class="auth-visual" aria-hidden="true">
        <img [src]="hero" alt="" width="900" height="1100" />
        <div class="auth-visual-copy">
          <span class="eyebrow light">The NammaAngadi Club</span>
          <h2>A wardrobe that remembers you.</h2>
          <p>Save your favourite styles, keep addresses ready and track every order in one place.</p>
        </div>
      </section>

      <section class="auth-panel">
        <div class="auth-panel-inner">
          <a routerLink="/" class="auth-brand brand-word" aria-label="NAMMAANGADI home">NAMMA<span>ANGADI</span></a>
          <h1>{{ mode() === 'login' ? 'Welcome back' : 'Create your account' }}</h1>
          <p class="muted auth-sub">
            {{ mode() === 'login' ? 'Sign in to sync your wishlist, bag and orders.' : 'Join to save favourites and check out faster.' }}
          </p>

          <div class="auth-tabs" role="tablist" aria-label="Sign in or register">
            <button type="button" role="tab" [attr.aria-selected]="mode() === 'login'" [class.active]="mode() === 'login'"
                    (click)="setMode('login')">Sign in</button>
            <button type="button" role="tab" [attr.aria-selected]="mode() === 'register'" [class.active]="mode() === 'register'"
                    (click)="setMode('register')">Create account</button>
          </div>

          <form class="auth-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label for="auth-email">Email address</label>
              <input id="auth-email" type="email" formControlName="email" autocomplete="email" placeholder="you@example.com"
                     [attr.aria-invalid]="invalid('email')" aria-describedby="auth-email-err" />
              @if (invalid('email')) {
                <p class="field-error" id="auth-email-err">
                  {{ form.controls.email.hasError('required') ? 'Email is required.' : 'Enter a valid email address.' }}
                </p>
              }
            </div>

            <div class="field">
              <label for="auth-password">Password</label>
              <div class="password-wrap">
                <input id="auth-password" [type]="showPassword() ? 'text' : 'password'" formControlName="password"
                       [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
                       placeholder="At least 8 characters" [attr.aria-invalid]="invalid('password')" aria-describedby="auth-password-err" />
                <button type="button" class="password-toggle" (click)="showPassword.set(!showPassword())"
                        [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                        [attr.aria-pressed]="showPassword()">
                  <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="18" />
                </button>
              </div>
              @if (invalid('password')) {
                <p class="field-error" id="auth-password-err">
                  {{ form.controls.password.hasError('required') ? 'Password is required.' : 'Password must be between 8 and 64 characters.' }}
                </p>
              }
            </div>

            @if (error()) {
              <div class="alert-banner" role="alert"><app-icon name="close" [size]="16" /> {{ error() }}</div>
            }

            <button type="submit" class="btn btn-lg btn-block" [disabled]="busy()">
              @if (busy()) {
                {{ mode() === 'login' ? 'Signing in…' : 'Creating account…' }}
              } @else {
                {{ mode() === 'login' ? 'Sign in' : 'Create account' }}
                <app-icon name="arrow-right" [size]="16" />
              }
            </button>
          </form>

          <p class="auth-switch">
            @if (mode() === 'login') {
              New to NammaAngadi? <button type="button" class="link-btn" (click)="setMode('register')">Create an account</button>
            } @else {
              Already have an account? <button type="button" class="link-btn" (click)="setMode('login')">Sign in</button>
            }
          </p>

          <p class="auth-trust"><app-icon name="shield" [size]="14" /> Your details are encrypted and never shared.</p>
        </div>
      </section>
    </div>
  `
})
export class Login {
  private auth = inject(AuthService);
  private cart = inject(CartStore);
  private wishlist = inject(WishlistStore);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private seo = inject(Seo);

  hero = HERO;
  mode = signal<'login' | 'register'>('login');
  showPassword = signal(false);
  busy = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]]
  });

  constructor() {
    this.seo.set('Sign In', 'Sign in or create your NAMMAANGADI account to save favourites and track orders.');
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.mode.set(params.get('mode') === 'register' ? 'register' : 'login');
    });
  }

  setMode(next: 'login' | 'register') {
    this.mode.set(next);
    this.error.set('');
    this.form.reset({ email: this.form.controls.email.value, password: '' });
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { mode: next === 'register' ? 'register' : null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  invalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  submit() {
    if (this.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    const cleanEmail = email.trim().toLowerCase();

    if (this.mode() === 'login') {
      this.auth.login(cleanEmail, password).subscribe({
        next: () => this.onAuthenticated(),
        error: err => {
          this.busy.set(false);
          this.error.set(errorMessage(err, 'Sign in failed. Check your email and password.'));
        }
      });
      return;
    }

    this.auth.register(cleanEmail, password).subscribe({
      next: () => {
        this.auth.login(cleanEmail, password).subscribe({
          next: () => this.onAuthenticated(),
          error: () => {
            this.busy.set(false);
            this.mode.set('login');
            this.error.set('Account created. Please sign in with your new password.');
          }
        });
      },
      error: err => {
        this.busy.set(false);
        this.error.set(errorMessage(err, 'Could not create your account. Please try again.'));
      }
    });
  }

  private onAuthenticated() {
    this.cart.mergeGuest();
    this.wishlist.merge();
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const safeReturn = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : null;
    this.busy.set(false);
    this.router.navigateByUrl(safeReturn ?? (this.auth.isAdmin() ? '/admin' : '/'));
  }
}
